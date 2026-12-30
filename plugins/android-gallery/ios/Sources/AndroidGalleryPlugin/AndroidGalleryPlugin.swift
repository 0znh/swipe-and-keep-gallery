import Capacitor
import Photos
import UIKit
import WebKit

// iOS counterpart of the Android plugin. It keeps the same JS name and methods.
@objc(AndroidGalleryPlugin)
public class AndroidGalleryPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AndroidGalleryPlugin"
    public let jsName = "AndroidGallery"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "checkAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listMedia", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deleteMedia", returnType: CAPPluginReturnPromise)
    ]
    private var deleting = false

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(resumed),
            name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    @objc private func resumed() {
        if !deleting { bridge?.triggerWindowJSEvent(eventName: "swipephoto-gallery-resume") }
    }

    private func access() -> String {
        switch PHPhotoLibrary.authorizationStatus(for: .readWrite) {
        case .authorized: return "full"
        case .limited: return "limited"
        default: return "denied"
        }
    }

    @objc func checkAccess(_ call: CAPPluginCall) {
        call.resolve(["access": access()])
    }

    @objc func requestAccess(_ call: CAPPluginCall) {
        PHPhotoLibrary.requestAuthorization(for: .readWrite) { _ in
            call.resolve(["access": self.access()])
        }
    }

    @objc func listMedia(_ call: CAPPluginCall) {
        if access() == "denied" { call.reject("Accès à la galerie non autorisé."); return }
        let offset = max(0, call.getInt("offset") ?? 0)
        let limit = min(200, max(1, call.getInt("limit") ?? 200))
        DispatchQueue.global(qos: .userInitiated).async {
            let options = PHFetchOptions()
            options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
            options.predicate = NSPredicate(format: "mediaType == %d OR mediaType == %d",
                PHAssetMediaType.image.rawValue, PHAssetMediaType.video.rawValue)
            let assets = PHAsset.fetchAssets(with: options)
            var items: [JSObject] = []
            var index = offset
            while index < assets.count && items.count < limit {
                let asset = assets.object(at: index)
                let resource = PHAssetResource.assetResources(for: asset).first
                let size = (resource?.value(forKey: "fileSize") as? NSNumber)?.doubleValue ?? 0
                var item = JSObject()
                item["uri"] = "ph://" + asset.localIdentifier
                item["kind"] = asset.mediaType == .video ? "video" : "photo"
                item["name"] = resource?.originalFilename ?? "Média"
                item["timestamp"] = (asset.creationDate?.timeIntervalSince1970 ?? 0) * 1000
                item["size"] = size
                item["screenshot"] = asset.mediaSubtypes.contains(.photoScreenshot)
                items.append(item)
                index += 1
            }
            call.resolve(["items": items, "hasMore": index < assets.count])
        }
    }

    @objc func deleteMedia(_ call: CAPPluginCall) {
        let uris = call.getArray("uris", String.self) ?? []
        if uris.isEmpty || uris.count > 500 || !uris.allSatisfy({ $0.hasPrefix("ph://") }) {
            call.reject("Lot de suppression invalide"); return
        }
        if access() == "denied" { call.reject("Suppression impossible. Les médias restent dans la corbeille."); return }
        if deleting { call.reject("Une suppression est déjà en cours."); return }
        deleting = true
        let ids = uris.map { String($0.dropFirst(5)) }
        let assets = PHAsset.fetchAssets(withLocalIdentifiers: ids, options: nil)
        let verified: () -> [String] = {
            let remaining = PHAsset.fetchAssets(withLocalIdentifiers: ids, options: nil)
            var left = Set<String>()
            remaining.enumerateObjects { asset, _, _ in left.insert(asset.localIdentifier) }
            // With limited access, absence proves nothing for assets we could not see before.
            var seen = Set<String>()
            assets.enumerateObjects { asset, _, _ in seen.insert(asset.localIdentifier) }
            let full = self.access() == "full"
            return ids.filter { !left.contains($0) && (full || seen.contains($0)) }.map { "ph://" + $0 }
        }
        if assets.count == 0 {
            deleting = false
            call.resolve(["cancelled": false, "deletedUris": verified()]); return
        }
        // iOS always shows its own confirmation dialog here.
        PHPhotoLibrary.shared().performChanges({
            PHAssetChangeRequest.deleteAssets(assets)
        }, completionHandler: { success, _ in
            DispatchQueue.main.async {
                self.deleting = false
                if success {
                    call.resolve(["cancelled": false, "deletedUris": verified()])
                } else {
                    call.resolve(["cancelled": true, "deletedUris": []])
                }
            }
        })
    }
}

// Serves gallery originals to the web view: swipemedia://asset/?id=<localIdentifier>
final class SwipeMediaHandler: NSObject, WKURLSchemeHandler {
    private var active = Set<ObjectIdentifier>()

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        active.insert(ObjectIdentifier(task))
        guard let url = task.request.url,
              let id = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "id" })?.value,
              let asset = PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil).firstObject
        else { fail(task); return }
        if asset.mediaType == .video { video(asset, task) } else { image(asset, task) }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        active.remove(ObjectIdentifier(task))
    }

    private func finish(_ task: WKURLSchemeTask, status: Int, headers: [String: String], data: Data) {
        DispatchQueue.main.async {
            guard self.active.remove(ObjectIdentifier(task)) != nil, let url = task.request.url,
                  let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)
            else { return }
            task.didReceive(response)
            task.didReceive(data)
            task.didFinish()
        }
    }

    private func fail(_ task: WKURLSchemeTask) {
        finish(task, status: 404, headers: ["Content-Type": "text/plain"], data: Data())
    }

    private func image(_ asset: PHAsset, _ task: WKURLSchemeTask) {
        let options = PHImageRequestOptions()
        options.deliveryMode = .highQualityFormat
        options.resizeMode = .exact
        options.isNetworkAccessAllowed = true // originals stored in iCloud
        PHImageManager.default().requestImage(for: asset, targetSize: CGSize(width: 2048, height: 2048),
            contentMode: .aspectFit, options: options) { picture, _ in
            DispatchQueue.global(qos: .userInitiated).async {
                guard let data = picture?.jpegData(compressionQuality: 0.85) else { self.fail(task); return }
                self.finish(task, status: 200,
                    headers: ["Content-Type": "image/jpeg", "Content-Length": String(data.count)], data: data)
            }
        }
    }

    private func video(_ asset: PHAsset, _ task: WKURLSchemeTask) {
        let resources = PHAssetResource.assetResources(for: asset)
        guard let resource = resources.first(where: { $0.type == .fullSizeVideo }) ?? resources.first(where: { $0.type == .video })
        else { fail(task); return }
        let safeName = asset.localIdentifier.replacingOccurrences(of: "/", with: "_")
        let ext = (resource.originalFilename as NSString).pathExtension.lowercased()
        let file = FileManager.default.temporaryDirectory.appendingPathComponent(safeName + "." + (ext.isEmpty ? "mov" : ext))
        if FileManager.default.fileExists(atPath: file.path) { send(file, task); return }
        let partial = file.appendingPathExtension(UUID().uuidString)
        let options = PHAssetResourceRequestOptions()
        options.isNetworkAccessAllowed = true
        PHAssetResourceManager.default().writeData(for: resource, toFile: partial, options: options) { error in
            if error == nil { try? FileManager.default.moveItem(at: partial, to: file) }
            try? FileManager.default.removeItem(at: partial)
            if FileManager.default.fileExists(atPath: file.path) { self.send(file, task) } else { self.fail(task) }
        }
    }

    private func send(_ file: URL, _ task: WKURLSchemeTask) {
        let range = task.request.value(forHTTPHeaderField: "Range")
        DispatchQueue.global(qos: .userInitiated).async {
            guard let data = try? Data(contentsOf: file, options: .mappedIfSafe), !data.isEmpty else { self.fail(task); return }
            let type = file.pathExtension == "mp4" ? "video/mp4" : "video/quicktime"
            var headers = ["Content-Type": type, "Accept-Ranges": "bytes"]
            guard let range = range, range.hasPrefix("bytes=") else {
                headers["Content-Length"] = String(data.count)
                self.finish(task, status: 200, headers: headers, data: data); return
            }
            let parts = range.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false)
            let start = Int(parts.first ?? "") ?? 0
            let end = min(parts.count > 1 ? (Int(parts[1]) ?? data.count - 1) : data.count - 1, data.count - 1)
            guard start >= 0, start <= end else { self.fail(task); return }
            let slice = data.subdata(in: start..<(end + 1))
            headers["Content-Range"] = "bytes \(start)-\(end)/\(data.count)"
            headers["Content-Length"] = String(slice.count)
            self.finish(task, status: 206, headers: headers, data: slice)
        }
    }
}

// Referenced by Main.storyboard so the scheme is registered before the web view exists.
@objc(SwipeViewController)
public class SwipeViewController: CAPBridgeViewController {
    override open func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let configuration = super.webViewConfiguration(for: instanceConfiguration)
        configuration.setURLSchemeHandler(SwipeMediaHandler(), forURLScheme: "swipemedia")
        return configuration
    }
}
