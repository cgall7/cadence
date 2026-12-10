import Network
import UIKit
import UniformTypeIdentifiers
import WebKit

// The installed edition serves its own compiled files. Loopback gives WebKit
// a persistent origin for local storage, IndexedDB, imports and downloads.
final class BundledSite {
    static let port: UInt16 = 49872
    let url = URL(string: "http://127.0.0.1:\(port)/")!
    let listener: NWListener
    let directory: URL
    let queue = DispatchQueue(label: "Cadence.bundled-site")

    init(directory: URL) throws {
        self.directory = directory
        let parameters = NWParameters.tcp
        parameters.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: NWEndpoint.Port(rawValue: Self.port)!)
        listener = try NWListener(using: parameters)
    }

    func start(_ ready: @escaping (Result<Void, Error>) -> Void) {
        listener.stateUpdateHandler = { state in
            switch state {
            case .ready: DispatchQueue.main.async { ready(.success(())) }
            case .failed(let error): DispatchQueue.main.async { ready(.failure(error)) }
            default: break
            }
        }
        listener.newConnectionHandler = { [weak self] connection in
            guard let self else { connection.cancel(); return }
            connection.start(queue: self.queue)
            self.receive(connection, previous: Data())
        }
        listener.start(queue: queue)
    }

    private func receive(_ connection: NWConnection, previous: Data) {
        connection.receive(minimumIncompleteLength: 1, maximumLength: 8192) { [weak self] data, _, complete, error in
            guard let self, let data, error == nil else { connection.cancel(); return }
            let bytes = previous + data
            guard bytes.count <= 32768 else { connection.cancel(); return }
            guard bytes.range(of: Data("\r\n\r\n".utf8)) != nil else {
                if complete { connection.cancel() } else { self.receive(connection, previous: bytes) }
                return
            }
            let message = String(decoding: bytes, as: UTF8.self)
            let first = message.components(separatedBy: "\r\n")[0].split(separator: " ")
            guard first.count == 3, first[0] == "GET" || first[0] == "HEAD",
                  message.lowercased().contains("\r\nhost: 127.0.0.1:\(Self.port)\r\n"),
                  let path = String(first[1]).components(separatedBy: "?").first?.removingPercentEncoding,
                  path.hasPrefix("/"), !path.contains("\\"), !path.contains("\0"),
                  !path.split(separator: "/").contains("..") else {
                self.reply(connection, code: "400 Bad Request"); return
            }
            var file = self.directory.appendingPathComponent(path)
            var isDirectory: ObjCBool = false
            if FileManager.default.fileExists(atPath: file.path, isDirectory: &isDirectory), isDirectory.boolValue {
                file.appendPathComponent("index.html")
            }
            guard let content = try? Data(contentsOf: file, options: .mappedIfSafe) else {
                self.reply(connection, code: "404 Not Found"); return
            }
            let explicit = ["js": "application/javascript", "webmanifest": "application/manifest+json", "css": "text/css", "svg": "image/svg+xml", "html": "text/html; charset=utf-8"]
            let type = explicit[file.pathExtension] ?? UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
            self.reply(connection, code: "200 OK", type: type, bytes: content, head: first[0] == "HEAD")
        }
    }

    private func reply(_ connection: NWConnection, code: String, type: String = "text/plain", bytes: Data = Data(), head: Bool = false) {
        let headers = Data("HTTP/1.1 \(code)\r\nContent-Type: \(type)\r\nContent-Length: \(bytes.count)\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n".utf8)
        let close: NWConnection.SendCompletion = .contentProcessed { _ in connection.cancel() }
        if head || bytes.isEmpty {
            connection.send(content: headers, completion: close)
            return
        }
        // Keep the mapped asset separate from the header buffer to avoid a
        // second allocation and copy of the entire image or script.
        connection.batch {
            connection.send(content: headers, isComplete: false, completion: .contentProcessed { error in
                if error != nil { connection.cancel() }
            })
            connection.send(content: bytes, completion: close)
        }
    }
}

@MainActor
private final class DaybookHaptics: NSObject, WKScriptMessageHandler {
    private let selection = UISelectionFeedbackGenerator()
    private let completion = UINotificationFeedbackGenerator()

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.protocol == "http",
              origin.host == "127.0.0.1", origin.port == Int(BundledSite.port),
              !UIAccessibility.isReduceMotionEnabled, let feedback = message.body as? String else { return }
        switch feedback {
        case "selection": selection.selectionChanged()
        case "success": completion.notificationOccurred(.success)
        default: break
        }
    }
}

final class Reader: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private let browser = WKWebView()
    private var site: BundledSite?
    private var downloads: [ObjectIdentifier: URL] = [:]

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        let background = UIColor(red: 16/255, green: 21/255, blue: 24/255, alpha: 1)
        view.backgroundColor = background
        browser.underPageBackgroundColor = background
        browser.navigationDelegate = self
        browser.uiDelegate = self
        browser.configuration.userContentController.add(DaybookHaptics(), name: "cadenceHaptic")
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        browser.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(browser)
        NSLayoutConstraint.activate([
            browser.leadingAnchor.constraint(equalTo: view.leadingAnchor), browser.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            browser.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor), browser.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])
        do {
            guard let assets = Bundle.main.url(forResource: "Cadence", withExtension: nil) else { show("Missing bundled daybook."); return }
            let server = try BundledSite(directory: assets)
            site = server
            server.start { [weak self] result in
                switch result {
                case .success: self?.browser.load(URLRequest(url: server.url))
                case .failure(let error): self?.show(error.localizedDescription)
                }
            }
        } catch { show(error.localizedDescription) }
    }

    private func show(_ message: String) {
        let alert = UIAlertController(title: "Cadence", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if action.shouldPerformDownload { decisionHandler(.download); return }
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if url.host == "127.0.0.1" && url.port == Int(BundledSite.port) { decisionHandler(.allow); return }
        decisionHandler(.cancel)
        if action.navigationType == .linkActivated, url.scheme == "https" { UIApplication.shared.open(url) }
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let file = folder.appendingPathComponent(URL(fileURLWithPath: suggestedFilename).lastPathComponent)
            downloads[ObjectIdentifier(download)] = file
            completionHandler(file)
        } catch { completionHandler(nil); show(error.localizedDescription) }
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
        let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        share.popoverPresentationController?.sourceView = view
        share.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: file.deletingLastPathComponent()) }
        present(share, animated: true)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if let file = downloads.removeValue(forKey: ObjectIdentifier(download)) { try? FileManager.default.removeItem(at: file.deletingLastPathComponent()) }
        show(error.localizedDescription)
    }
}

@main
final class App: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = Reader()
        self.window = window
        window.makeKeyAndVisible()
        return true
    }
}
