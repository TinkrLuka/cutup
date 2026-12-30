// Cutup as a Mac app: one window, the whole game in it. The game files are inside the app; a small
// server that only this Mac can reach hands them to the window.
import AppKit
import Network
import WebKit

let args = CommandLine.arguments
/// `--check <picture.png> [seconds] [query]`: no window and no Dock icon, load, drive, save a picture, say what happened, quit.
let check: String? = args.firstIndex(of: "--check").flatMap { args.count > $0 + 1 ? args[$0 + 1] : nil }
let web = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL

final class Server {
  private var listener: NWListener?
  private let line = DispatchQueue(label: "cutup.files", attributes: .concurrent)
  private let kinds = ["html": "text/html; charset=utf-8", "js": "text/javascript", "css": "text/css", "json": "application/json", "webp": "image/webp", "png": "image/png", "jpg": "image/jpeg", "wasm": "application/wasm", "glb": "model/gltf-binary", "svg": "image/svg+xml", "mp3": "audio/mpeg", "wav": "audio/wav", "ogg": "audio/ogg", "m4a": "audio/mp4"]

  /// The same port every time, because money and garage are kept by address. If something else has it, the next one.
  func start(_ port: UInt16 = 52917, ready: @escaping (UInt16) -> Void) {
    let p = NWParameters.tcp
    p.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: NWEndpoint.Port(rawValue: port)!)
    guard let l = try? NWListener(using: p) else { return start(port + 1, ready: ready) }
    listener = l
    l.newConnectionHandler = { [weak self] c in c.start(queue: self!.line); self!.read(c, Data()) }
    l.stateUpdateHandler = { [weak self] s in
      switch s {
      case .ready: DispatchQueue.main.async { ready(port) }
      case .failed: l.cancel(); if port < 52957 { self?.start(port + 1, ready: ready) }
      default: break
      }
    }
    l.start(queue: line)
  }

  private func read(_ c: NWConnection, _ had: Data) {
    c.receive(minimumIncompleteLength: 1, maximumLength: 65536) { [weak self] data, _, done, error in
      guard let self, let data, error == nil else { return c.cancel() }
      let all = had + data
      guard let end = all.range(of: Data("\r\n\r\n".utf8)) else { return all.count > 65536 || done ? c.cancel() : self.read(c, all) }
      self.answer(c, String(decoding: all[..<end.lowerBound], as: UTF8.self)) { self.read(c, Data(all[end.upperBound...])) }
    }
  }

  private func answer(_ c: NWConnection, _ head: String, then: @escaping () -> Void) {
    let first = head.split(separator: "\r\n").first?.split(separator: " ") ?? []
    var path = first.count > 1 ? String(first[1].split(separator: "?", omittingEmptySubsequences: false)[0]) : "/"
    path = path.removingPercentEncoding ?? "/"
    if path == "/" { path = "/index.html" }
    let file = web.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
    let body = first.first == "GET" && file.path.hasPrefix(web.path + "/") ? try? Data(contentsOf: file, options: .mappedIfSafe) : nil
    let kind = kinds[file.pathExtension.lowercased()] ?? "application/octet-stream"
    var out = Data("HTTP/1.1 \(body == nil ? "404 Not Found" : "200 OK")\r\nContent-Type: \(kind)\r\nContent-Length: \(body?.count ?? 0)\r\nCache-Control: no-cache\r\n\r\n".utf8)
    if let body { out.append(body) }
    c.send(content: out, completion: .contentProcessed { e in e == nil ? then() : c.cancel() })
  }
}

/// Keys the game does not use make no error sound.
final class Window: NSWindow { override func noResponder(for s: Selector) {} }

final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler {
  let server = Server()
  var view: WKWebView!
  var window: Window?

  func applicationDidFinishLaunching(_: Notification) {
    let set = WKWebViewConfiguration()
    set.mediaTypesRequiringUserActionForPlayback = []
    if check != nil {
      set.websiteDataStore = .nonPersistent()
      set.preferences.inactiveSchedulingPolicy = .none
      set.userContentController.add(self, name: "say")
      // a page without a window gets no pictures: hand them out by the clock, and keep it silent
      set.userContentController.addUserScript(WKUserScript(source: """
        const clock = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 1000 / 60)']))), due = [], late = [], slow = window.setTimeout.bind(window);
        clock.onmessage = () => { const now = performance.now(); for (const f of due.splice(0)) f(now); for (let i = late.length - 1; i >= 0; i--) if (late[i].at <= now) { const [l] = late.splice(i, 1); l.f(...l.a); } };
        window.requestAnimationFrame = (f) => due.push(f);
        window.setTimeout = (f, ms = 0, ...a) => { late.push({ f, a, at: performance.now() + ms }); return 0; };
        Object.defineProperty(document, 'hidden', { get: () => false });
        const say = (t) => webkit.messageHandlers.say.postMessage(String(t));
        addEventListener('error', (e) => say('ERROR ' + e.message + ' ' + (e.filename || '') + ':' + e.lineno));
        addEventListener('unhandledrejection', (e) => say('ERROR ' + (e.reason && e.reason.stack || e.reason)));
        const err = console.error; console.error = (...a) => { say('ERROR ' + a.join(' ')); err(...a); };
        const add = AudioWorklet.prototype.addModule; AudioWorklet.prototype.addModule = function (u, ...r) { window.heard = String(u); return add.call(this, u, ...r); };
        const con = AudioNode.prototype.connect; window.straight = (a, b) => con.call(a, b); AudioNode.prototype.connect = function (to, ...r) { return to === this.context.destination ? to : con.call(this, to, ...r); };
        """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
    view = WKWebView(frame: NSRect(x: 0, y: 0, width: 1470, height: 870), configuration: set)
    view.navigationDelegate = self
    if check == nil {
      let w = Window(contentRect: view.frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
      w.title = "Cutup"; w.backgroundColor = .black; w.contentView = view; w.center()
      w.collectionBehavior = .fullScreenPrimary; w.setFrameAutosaveName("Cutup"); w.isReleasedWhenClosed = false
      w.makeKeyAndOrderFront(nil); w.makeFirstResponder(view); NSApp.activate(); window = w
    }
    server.start { port in self.view.load(URLRequest(url: URL(string: "http://127.0.0.1:\(port)/\(check == nil ? "" : "?test&" + (args.count > args.firstIndex(of: "--check")! + 3 ? args[args.firstIndex(of: "--check")! + 3] : ""))")!)) }
  }
  func applicationShouldTerminateAfterLastWindowClosed(_: NSApplication) -> Bool { true }
  func userContentController(_: WKUserContentController, didReceive m: WKScriptMessage) { print(m.body); fflush(stdout) }
  func webView(_ v: WKWebView, didFinish _: WKNavigation!) {
    v.window?.makeFirstResponder(v)
    guard let check else { return }
    let at = args.firstIndex(of: "--check")!, seconds = args.count > at + 2 ? Double(args[at + 2]) ?? 6 : 6
    let js = """
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)), t0 = performance.now();
      while (!window.cutup && performance.now() - t0 < 90000) await wait(100);
      const c = window.cutup; if (!c) return { said: 'never started: ' + document.body.innerText.slice(0, 300) };
      const loaded = Math.round(performance.now() - t0);
      try { await Promise.race([c.sound.start(), wait(3000)]); } catch (e) { say('ERROR sound ' + e); }
      const q = c.road.chain[0].part, pl = q.plan, s = pl.deck ? pl.deck[0] + (pl.deck[1] - pl.deck[0]) * 0.36 : pl.tunnel ? (pl.tunnel[0] + pl.tunnel[1]) / 2 : 150;
      c.traffic.setEnabled(false, c.car); c.car.place(c.road, s, 0, 27); c.rig.snap(); c.traffic.setEnabled(true, c.car);
      dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp', key: 'ArrowUp' }));
      await wait(1000); c.probe.on = true; await wait(seconds * 1000); c.probe.on = false;
      const a = [...c.probe.dt.slice(0, c.probe.n)].sort((x, y) => x - y), p = c.car.pose;
      const words = { loaded, backend: c.backend, sound: c.sound.ctx ? c.sound.ctx.state : 'none', roads: [...new Set(c.road.chain.map((q) => q.part.plan.name))], metres: Math.round(p.s), mph: Math.round(c.car.speed * 2.237), cars: c.traffic.live.reduce((n, v) => n + v, 0), near: c.traffic.nearMisses, pictures: a.length, middle: a[a.length >> 1], worst: a[a.length - 1] };
      // one second of the engine, worked out without playing it
      try {
        const o = new OfflineAudioContext(2, 48000, 48000); await o.audioWorklet.addModule(window.heard);
        const n = new AudioWorkletNode(o, 'car-sound', { numberOfInputs: 0, outputChannelCount: [2] }); n.parameters.forEach((q, name) => { const mine = c.sound.node.parameters.get(name); if (mine) q.value = mine.value; });
        const g = o.createGain(); n.connect(g); window.straight(g, o.destination);
        const d = (await o.startRendering()).getChannelData(0); let e = 0; for (const v of d) e += v * v; words.loudness = Math.sqrt(e / d.length).toFixed(4);
      } catch (e) { words.loudness = 'ERROR ' + e; }
      const canvas = document.getElementById('view'), copy = document.createElement('canvas'); copy.width = canvas.width; copy.height = canvas.height;
      await new Promise((r) => { const w = () => { const d = c.camera.position.x; setTimeout(() => { copy.getContext('2d').drawImage(canvas, 0, 0); r(); }, 0); }; requestAnimationFrame(w); });
      return { said: JSON.stringify(words), png: copy.toDataURL('image/png') };
      """
    v.callAsyncJavaScript(js, arguments: ["seconds": seconds], in: nil, in: .page) { r in
      if case .success(let any) = r, let d = any as? [String: Any] {
        print(d["said"] ?? "")
        if let png = d["png"] as? String, let bytes = Data(base64Encoded: String(png.split(separator: ",").last ?? "")) { try? bytes.write(to: URL(fileURLWithPath: check)) }
      } else { print("ERROR \(r)") }
      exit(0)
    }
  }
}

func menu() -> NSMenu {
  let bar = NSMenu(), app = NSMenu(), look = NSMenu(title: "View")
  app.addItem(withTitle: "Hide Cutup", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
  app.addItem(withTitle: "Quit Cutup", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
  let full = look.addItem(withTitle: "Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f"); full.keyEquivalentModifierMask = [.command, .control]
  look.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
  for m in [app, look] { let i = NSMenuItem(); i.submenu = m; bar.addItem(i) }
  return bar
}
let app = NSApplication.shared, me = App()
app.setActivationPolicy(check == nil ? .regular : .prohibited)
app.mainMenu = menu(); app.delegate = me
app.run()
