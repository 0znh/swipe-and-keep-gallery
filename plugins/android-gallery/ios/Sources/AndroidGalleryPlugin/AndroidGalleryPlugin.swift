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
    private let mediaQueue: OperationQueue = {
        let queue = OperationQueue()
        queue.maxConcurrentOperationCount = 3
        queue.qualityOfService = .userInitiated
        return queue
    }()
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

    // Writes a file the web view can read: a JPEG preview (size > 0) or the video itself (size == 0).
    @objc func resolveMedia(_ call: CAPPluginCall) {
        let uri = call.getString("uri") ?? ""
        let size = min(2048, max(0, call.getInt("size") ?? 0))
        guard uri.hasPrefix("ph://") else { call.reject("Référence média invalide"); return }
        let id = String(uri.dropFirst(5))
        mediaQueue.addOperation {
            guard let asset = PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil).firstObject
            else { call.reject("Média introuvable dans la galerie"); return }
            let name = id.replacingOccurrences(of: "/", with: "_")
            if size > 0 { self.writeImage(asset, name, size, call) } else { self.writeVideo(asset, name, call) }
        }
    }

    private func writeImage(_ asset: PHAsset, _ name: String, _ size: Int, _ call: CAPPluginCall) {
        let file = cache.appendingPathComponent("\(name)_\(size).jpg")
        if FileManager.default.fileExists(atPath: file.path) { call.resolve(["path": file.absoluteString]); return }
        let options = PHImageRequestOptions()
        options.isSynchronous = true
        options.deliveryMode = .highQualityFormat
        options.resizeMode = .fast
        options.isNetworkAccessAllowed = true // originals stored in iCloud
        var failure = "image indisponible"
        var data: Data?
        PHImageManager.default().requestImage(for: asset, targetSize: CGSize(width: size, height: size),
            contentMode: .aspectFit, options: options) { picture, info in
            data = picture?.jpegData(compressionQuality: 0.82)
            if let error = info?[PHImageErrorKey] as? Error { failure = error.localizedDescription }
        }
        do {
            guard let jpeg = data else { call.reject(failure); return }
            try jpeg.write(to: file, options: .atomic)
            call.resolve(["path": file.absoluteString])
        } catch { call.reject(error.localizedDescription) }
    }

    private func writeVideo(_ asset: PHAsset, _ name: String, _ call: CAPPluginCall) {
        let resources = PHAssetResource.assetResources(for: asset)
        guard let resource = resources.first(where: { $0.type == .fullSizeVideo }) ?? resources.first(where: { $0.type == .video })
        else { call.reject("vidéo indisponible"); return }
        let ext = (resource.originalFilename as NSString).pathExtension.lowercased()
        let file = cache.appendingPathComponent(name + "." + (ext.isEmpty ? "mov" : ext))
        if FileManager.default.fileExists(atPath: file.path) { call.resolve(["path": file.absoluteString]); return }
        let partial = cache.appendingPathComponent(UUID().uuidString)
        let options = PHAssetResourceRequestOptions()
        options.isNetworkAccessAllowed = true
        PHAssetResourceManager.default().writeData(for: resource, toFile: partial, options: options) { error in
            if error == nil { try? FileManager.default.moveItem(at: partial, to: file) }
            try? FileManager.default.removeItem(at: partial)
            if FileManager.default.fileExists(atPath: file.path) { call.resolve(["path": file.absoluteString]) }
            else { call.reject(error?.localizedDescription ?? "copie de la vidéo impossible") }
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
