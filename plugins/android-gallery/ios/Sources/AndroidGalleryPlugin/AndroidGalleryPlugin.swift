import Capacitor
import Photos
import UIKit

// iOS counterpart of the Android plugin. It keeps the same JS name and methods.
@objc(AndroidGalleryPlugin)
public class AndroidGalleryPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AndroidGalleryPlugin"
    public let jsName = "AndroidGallery"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "checkAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listMedia", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "resolveMedia", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deleteMedia", returnType: CAPPluginReturnPromise)
    ]
    private var deleting = false
    // Display copies only; emptied at each launch. Originals are never modified.
    private let cache = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("swipe-media", isDirectory: true)

    override public func load() {
        try? FileManager.default.removeItem(at: cache)
        try? FileManager.default.createDirectory(at: cache, withIntermediateDirectories: true)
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

    // Writes a file the web view can read: a JPEG (size > 0) or the video itself (size == 0).
    // network == false only uses what is already on the phone; network == true may download from iCloud.
    @objc func resolveMedia(_ call: CAPPluginCall) {
        let uri = call.getString("uri") ?? ""
        let size = min(2048, max(0, call.getInt("size") ?? 0))
        let network = call.getBool("network") ?? false
        guard uri.hasPrefix("ph://") else { call.reject("Référence média invalide"); return }
        let id = String(uri.dropFirst(5))
        DispatchQueue.global(qos: .userInitiated).async {
            guard let asset = PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil).firstObject
            else { call.reject("Média introuvable dans la galerie"); return }
            let name = id.replacingOccurrences(of: "/", with: "_")
            if size == 0 { self.writeVideo(asset, name, call); return }
            let file = self.cache.appendingPathComponent("\(name)_\(size).jpg")
            if FileManager.default.fileExists(atPath: file.path) { self.done(call, file, preview: false); return }
            if network { self.downloadImage(asset, file, size, call) } else { self.localImage(asset, name, file, size, call) }
        }
    }

    private func done(_ call: CAPPluginCall, _ file: URL, preview: Bool) {
        call.resolve(["path": file.absoluteString, "preview": preview])
    }

    private func save(_ picture: UIImage?, _ file: URL) -> Bool {
        guard let jpeg = picture?.jpegData(compressionQuality: 0.82) else { return false }
        return (try? jpeg.write(to: file, options: .atomic)) != nil
    }

    @discardableResult
    private func request(_ asset: PHAsset, _ size: Int, _ mode: PHImageRequestOptionsDeliveryMode, network: Bool,
                         _ handler: @escaping (UIImage?) -> Void) -> PHImageRequestID {
        let options = PHImageRequestOptions()
        options.deliveryMode = mode
        options.resizeMode = .fast
        options.isNetworkAccessAllowed = network
        return PHImageManager.default().requestImage(for: asset, targetSize: CGSize(width: size, height: size),
            contentMode: .aspectFit, options: options) { picture, _ in handler(picture) }
    }

    private func localImage(_ asset: PHAsset, _ name: String, _ file: URL, _ size: Int, _ call: CAPPluginCall) {
        request(asset, size, .highQualityFormat, network: false) { picture in
            if self.save(picture, file) { self.done(call, file, preview: false); return }
            // Original only in iCloud: show the small copy the phone keeps.
            self.request(asset, size, .fastFormat, network: false) { small in
                let preview = self.cache.appendingPathComponent("\(name)_\(size)_preview.jpg")
                if self.save(small, preview) { self.done(call, preview, preview: true) }
                else { call.reject("pas d'aperçu sur le téléphone") }
            }
        }
    }

    private func downloadImage(_ asset: PHAsset, _ file: URL, _ size: Int, _ call: CAPPluginCall) {
        DispatchQueue.main.async {
            var finished = false
            let id = self.request(asset, size, .highQualityFormat, network: true) { picture in
                let saved = self.save(picture, file)
                DispatchQueue.main.async {
                    if finished { return }
                    finished = true
                    if saved { self.done(call, file, preview: false) }
                    else { call.reject("téléchargement iCloud impossible") }
                }
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 30) {
                if finished { return }
                finished = true
                PHImageManager.default().cancelImageRequest(id)
                call.reject("iCloud ne répond pas, vérifiez la connexion")
            }
        }
    }

    private func writeVideo(_ asset: PHAsset, _ name: String, _ call: CAPPluginCall) {
        let resources = PHAssetResource.assetResources(for: asset)
        guard let resource = resources.first(where: { $0.type == .fullSizeVideo }) ?? resources.first(where: { $0.type == .video })
        else { call.reject("vidéo indisponible"); return }
        let ext = (resource.originalFilename as NSString).pathExtension.lowercased()
        let file = cache.appendingPathComponent(name + "." + (ext.isEmpty ? "mov" : ext))
        if FileManager.default.fileExists(atPath: file.path) { done(call, file, preview: false); return }
        let partial = cache.appendingPathComponent(UUID().uuidString)
        FileManager.default.createFile(atPath: partial.path, contents: nil)
        guard let handle = try? FileHandle(forWritingTo: partial) else { call.reject("espace insuffisant"); return }
        let options = PHAssetResourceRequestOptions()
        options.isNetworkAccessAllowed = true
        // All state below is only touched on the main queue.
        DispatchQueue.main.async {
            var finished = false
            var failed = false
            var lastData = Date()
            var id: PHAssetResourceDataRequestID = 0
            let finish: (String?) -> Void = { message in
                if finished { return }
                finished = true
                try? handle.close()
                if message == nil { try? FileManager.default.moveItem(at: partial, to: file) }
                try? FileManager.default.removeItem(at: partial)
                if message == nil && FileManager.default.fileExists(atPath: file.path) { self.done(call, file, preview: false) }
                else { call.reject(message ?? "copie de la vidéo impossible") }
            }
            id = PHAssetResourceManager.default().requestData(for: resource, options: options, dataReceivedHandler: { data in
                DispatchQueue.main.async {
                    if finished { return }
                    lastData = Date()
                    do { try handle.write(contentsOf: data) } catch { failed = true }
                }
            }, completionHandler: { error in
                DispatchQueue.main.async { finish(failed ? "espace insuffisant" : error?.localizedDescription) }
            })
            func watch() {
                DispatchQueue.main.asyncAfter(deadline: .now() + 5) {
                    if finished { return }
                    if Date().timeIntervalSince(lastData) > 45 {
                        PHAssetResourceManager.default().cancelDataRequest(id)
                        finish("iCloud ne répond pas, vérifiez la connexion")
                    } else { watch() }
                }
            }
            watch()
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
