import SwiftUI
import Capacitor

// Musi has a folder with its own index.html for every page, so /gigs/ opens gigs/index.html.
struct MusiRouter: Router {
    var basePath: String = ""
    func route(for path: String) -> String {
        guard URL(fileURLWithPath: path).pathExtension.isEmpty else { return basePath + path }
        let page = path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        let file = page.isEmpty ? "/index.html" : "/" + page + "/index.html"
        return FileManager.default.fileExists(atPath: basePath + file) ? basePath + file : basePath + "/404.html"
    }
}

final class MusiViewController: CAPBridgeViewController {
    override func router() -> Router { MusiRouter() }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        MusiViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
