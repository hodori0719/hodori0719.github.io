import Foundation
import CoreGraphics
import CoreText
// tile spec.json — scatters motif cut-outs over a seamless tile.
// spec: { w, h, out, ink:[r,g,b] (0-255), bg:[r,g,b]? (flat preview), seed,
//         items:[{src,x,y,rot,scale,alpha,flip}], specks:{count,clusters,perCluster,spread,rmin,rmax,alpha},
//         wear:{cell,threshold,amount}, repeat: n (preview n×n) }
struct RNG { var s: UInt64; mutating func next() -> Double { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return Double(s % 1_000_000) / 1_000_000 } }
let spec = try! JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1]))) as! [String: Any]
func num(_ d: [String: Any], _ k: String, _ def: Double) -> Double { (d[k] as? NSNumber)?.doubleValue ?? def }
let W = Int(num(spec, "w", 1200)), H = Int(num(spec, "h", 1200))
var rng = RNG(s: UInt64(num(spec, "seed", 7)) &* 2654435761 &+ 1)
var acc = [Float](repeating: 0, count: W * H)
@inline(__always) func put(_ x: Int, _ y: Int, _ a: Float) {
    let xx = ((x % W) + W) % W, yy = ((y % H) + H) % H, i = yy * W + xx
    acc[i] = acc[i] + a * (1 - acc[i])
}
var cache: [String: Img] = [:]
for it in (spec["items"] as? [[String: Any]]) ?? [] {
    var m: Img
    if let text = it["text"] as? String {
        // typeset words (the sweater's plain sans), as an ink image
        let size = num(it, "size", 60)
        let font = CTFontCreateWithName(((it["font"] as? String) ?? "Helvetica") as CFString, size, nil)
        let attrs = [kCTFontAttributeName: font, kCTForegroundColorAttributeName: CGColor(gray: 1, alpha: 1), kCTKernAttributeName: num(it, "kern", 0)] as CFDictionary
        let line = CTLineCreateWithAttributedString(CFAttributedStringCreate(nil, text as CFString, attrs)!)
        let bounds = CTLineGetBoundsWithOptions(line, .useGlyphPathBounds)
        let tw = Int(bounds.width.rounded(.up)) + 8, th = Int(bounds.height.rounded(.up)) + 8
        let ctx = CGContext(data: nil, width: tw, height: th, bitsPerComponent: 8, bytesPerRow: tw, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)!
        ctx.setFillColor(gray: 0, alpha: 1); ctx.fill(CGRect(x: 0, y: 0, width: tw, height: th))
        ctx.textPosition = CGPoint(x: 4 - bounds.minX, y: 4 - bounds.minY)
        CTLineDraw(line, ctx)
        let d = ctx.data!.bindMemory(to: UInt8.self, capacity: tw * th)
        m = Img(w: tw, h: th, c: 4)
        for i in 0..<(tw * th) { m.p[i * 4] = 1; m.p[i * 4 + 1] = 1; m.p[i * 4 + 2] = 1; m.p[i * 4 + 3] = Float(d[i]) / 255 }
        // soften like the printed motifs (the photos are a little soft)
        let soft = boxBlur(m.channel(3), Int(num(it, "soften", 1)), passes: 1)
        for i in 0..<(tw * th) { m.p[i * 4 + 3] = smoothstep(0.25, 0.75, soft.p[i]) }
    } else {
        let path = it["src"] as! String
        if cache[path] == nil { cache[path] = loadImage(path) }
        m = cache[path]!
    }
    let cx = num(it, "x", 0), cy = num(it, "y", 0), sc = num(it, "scale", 1), al = Float(num(it, "alpha", 1))
    let t = num(it, "rot", 0) * .pi / 180, flip = (it["flip"] as? Bool) ?? false
    let c = cos(t), s = sin(t)
    let hw = Double(m.w) * sc / 2, hh = Double(m.h) * sc / 2
    let ex = abs(hw * c) + abs(hh * s), ey = abs(hw * s) + abs(hh * c)
    for y in Int(floor(cy - ey))...Int(ceil(cy + ey)) { for x in Int(floor(cx - ex))...Int(ceil(cx + ex)) {
        let dx = Double(x) + 0.5 - cx, dy = Double(y) + 0.5 - cy
        var u = (c * dx + s * dy) / sc, v = (-s * dx + c * dy) / sc
        if flip { u = -u }
        u += Double(m.w) / 2 - 0.5; v += Double(m.h) / 2 - 0.5
        let x0 = Int(floor(u)), y0 = Int(floor(v)); if x0 < -1 || y0 < -1 || x0 >= m.w || y0 >= m.h { continue }
        let fx = Float(u - Double(x0)), fy = Float(v - Double(y0))
        func g(_ a: Int, _ b: Int) -> Float { (a >= 0 && b >= 0 && a < m.w && b < m.h) ? m.at(a, b, 3) : 0 }
        let val = (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy
        if val > 0.003 { put(x, y, val * al) }
    } }
}
// spray specks, in clusters and loose
if let sp = spec["specks"] as? [String: Any] {
    let rmin = num(sp, "rmin", 0.6), rmax = num(sp, "rmax", 1.6), al = Float(num(sp, "alpha", 1))
    func dot(_ px: Double, _ py: Double) {
        let r = rmin + (rmax - rmin) * pow(rng.next(), 2), ax = 1 + rng.next() * 0.5
        for y in Int(floor(py - r - 2))...Int(ceil(py + r + 2)) { for x in Int(floor(px - r - 2))...Int(ceil(px + r + 2)) {
            let d = sqrt(pow((Double(x) + 0.5 - px) / ax, 2) + pow(Double(y) + 0.5 - py, 2))
            let v = Float(max(0, min(1, r + 0.5 - d))); if v > 0 { put(x, y, v * al) } } }
    }
    for _ in 0..<Int(num(sp, "count", 0)) { dot(rng.next() * Double(W), rng.next() * Double(H)) }
    for _ in 0..<Int(num(sp, "clusters", 0)) {
        let cx = rng.next() * Double(W), cy = rng.next() * Double(H), spread = num(sp, "spread", 30)
        for _ in 0..<Int(num(sp, "perCluster", 20)) {
            // box-muller
            let a = rng.next() * 2 * .pi, rr = sqrt(-2 * log(max(1e-6, rng.next()))) * spread / 2
            dot(cx + cos(a) * rr, cy + sin(a) * rr) } }
}
// wear: tileable value noise; where it's high the ink is thinned out (a worn print)
if let wr = spec["wear"] as? [String: Any] {
    let cell = Int(num(wr, "cell", 6)), thr = Float(num(wr, "threshold", 0.6)), amt = Float(num(wr, "amount", 0.6))
    let gw = W / cell, gh = H / cell
    var lat = [Float](repeating: 0, count: gw * gh); for i in 0..<lat.count { lat[i] = Float(rng.next()) }
    var lat2 = [Float](repeating: 0, count: (gw / 4) * (gh / 4)); for i in 0..<lat2.count { lat2[i] = Float(rng.next()) }
    func vn(_ l: [Float], _ lw: Int, _ lh: Int, _ fx: Double, _ fy: Double) -> Float {
        let x0 = Int(floor(fx)), y0 = Int(floor(fy)); let tx = Float(fx - floor(fx)), ty = Float(fy - floor(fy))
        let sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty)
        func L(_ a: Int, _ b: Int) -> Float { l[((b % lh + lh) % lh) * lw + ((a % lw + lw) % lw)] }
        return (L(x0, y0) * (1 - sx) + L(x0 + 1, y0) * sx) * (1 - sy) + (L(x0, y0 + 1) * (1 - sx) + L(x0 + 1, y0 + 1) * sx) * sy
    }
    for y in 0..<H { for x in 0..<W {
        let n = 0.65 * vn(lat, gw, gh, Double(x) / Double(cell), Double(y) / Double(cell)) + 0.35 * vn(lat2, gw / 4, gh / 4, Double(x) / Double(cell * 4), Double(y) / Double(cell * 4))
        let hole = smoothstep(thr, thr + Float(num(wr, "soft", 0.12)), n)
        acc[y * W + x] *= 1 - hole * amt } }
}
let ink = (spec["ink"] as? [NSNumber])?.map { Float($0.doubleValue) / 255 } ?? [1, 1, 1]
let reps = Int(num(spec, "repeat", 1))
let out = spec["out"] as! String
if let bgN = spec["bg"] as? [NSNumber] {
    let bg = bgN.map { Float($0.doubleValue) / 255 }
    var o = Img(w: W * reps, h: H * reps, c: 3)
    for y in 0..<(H * reps) { for x in 0..<(W * reps) { let a = acc[(y % H) * W + (x % W)]
        for k in 0..<3 { o.set(x, y, k, bg[k] * (1 - a) + ink[k] * a) } } }
    saveImage(o, out, jpegQuality: out.hasSuffix(".jpg") ? num(spec, "quality", 0.8) : nil)
} else {
    let levels = Float(num(spec, "levels", 0))   // quantise alpha (smaller file)
    func q(_ v: Float) -> Float { levels > 0 ? (v * levels).rounded() / levels : v }
    if (spec["gray"] as? Bool) ?? false {
        var o = Img(w: W, h: H, c: 2)
        for i in 0..<(W * H) { o.p[i * 2] = ink[0]; o.p[i * 2 + 1] = q(acc[i]) }
        saveImage(o, out)
    } else {
        var o = Img(w: W, h: H, c: 4)
        for i in 0..<(W * H) { for k in 0..<3 { o.p[i * 4 + k] = ink[k] }; o.p[i * 4 + 3] = q(acc[i]) }
        saveImage(o, out)
    }
}
print("wrote \(out)")
