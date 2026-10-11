import Foundation
import CoreGraphics
// cut alpha.png out x y w h [grow] [seeds "x,y;x,y" | "big"] [erase "x,y,w,h;..."] [rot deg] [pad]
// Lifts one motif out of the ink alpha: crop, blank out neighbours (erase rects), group
// strokes that are within `grow` px of each other, keep the groups touching the seed
// points (or the biggest one), then optionally rotate. Writes out.png (white ink,
// straight alpha) and out-view.png (black on white, to check).
let a = CommandLine.arguments
let src = luminance(loadImage(a[1]))
let out = a[2]
let X = Int(a[3])!, Y = Int(a[4])!, W = Int(a[5])!, H = Int(a[6])!
let grow = a.count > 7 ? Int(a[7])! : 4
let seedArg = a.count > 8 ? a[8] : "big"
let eraseArg = a.count > 9 ? a[9] : ""
let rot = a.count > 10 ? Double(a[10])! : 0
let pad = a.count > 11 ? Int(a[11])! : 6
var A = Img(w: W, h: H, c: 1)
for y in 0..<H { for x in 0..<W { let sx = X + x, sy = Y + y
    A.p[y * W + x] = (sx >= 0 && sy >= 0 && sx < src.w && sy < src.h) ? src.at(sx, sy) : 0 } }
if !eraseArg.isEmpty { for r in eraseArg.split(separator: ";") { let n = r.split(separator: ",").map { Int($0)! }
    for y in max(0, n[1])..<min(H, n[1] + n[3]) { for x in max(0, n[0])..<min(W, n[0] + n[2]) { A.p[y * W + x] = 0 } } } }
var M = A; for i in 0..<M.p.count { M.p[i] = A.p[i] > 0.35 ? 1 : 0 }
let G = rankFilter(M, grow, max: true)
let (lab, n) = components(G)
var keep = Set<Int32>()
if seedArg == "big" {
    var area = [Int](repeating: 0, count: n + 1); for i in 0..<lab.count where M.p[i] > 0.5 { area[Int(lab[i])] += 1 }
    if let best = (1...max(n, 1)).max(by: { area[$0] < area[$1] }) { keep.insert(Int32(best)) }
} else {
    for s in seedArg.split(separator: ";") { let p = s.split(separator: ",").map { Int($0)! }
        // nearest labelled pixel to the seed
        var bestD = Int.max, bestL: Int32 = 0
        for y in max(0, p[1] - 15)..<min(H, p[1] + 16) { for x in max(0, p[0] - 15)..<min(W, p[0] + 16) {
            let l = lab[y * W + x]; if l == 0 { continue }; let d = (x - p[0]) * (x - p[0]) + (y - p[1]) * (y - p[1]); if d < bestD { bestD = d; bestL = l } } }
        if bestL != 0 { keep.insert(bestL) } }
}
var K = Img(w: W, h: H, c: 1)
for i in 0..<lab.count where keep.contains(lab[i]) { K.p[i] = 1 }
let Kg = rankFilter(K, 1, max: true)   // a hair wider so soft edges survive
for i in 0..<A.p.count { A.p[i] *= Kg.p[i] }
// rotate (bilinear), about the centre, into a canvas big enough
var R = A
if rot != 0 {
    let t = rot * .pi / 180, c = cos(t), s = sin(t)
    let nw = Int((abs(Double(W) * c) + abs(Double(H) * s)).rounded(.up)) + 2, nh = Int((abs(Double(W) * s) + abs(Double(H) * c)).rounded(.up)) + 2
    R = Img(w: nw, h: nh, c: 1)
    for y in 0..<nh { for x in 0..<nw {
        let dx = Double(x) - Double(nw) / 2, dy = Double(y) - Double(nh) / 2
        let sx = c * dx + s * dy + Double(W) / 2, sy = -s * dx + c * dy + Double(H) / 2
        let x0 = Int(floor(sx)), y0 = Int(floor(sy)), fx = Float(sx - Double(x0)), fy = Float(sy - Double(y0))
        func g(_ xx: Int, _ yy: Int) -> Float { (xx >= 0 && yy >= 0 && xx < W && yy < H) ? A.at(xx, yy) : 0 }
        R.p[y * nw + x] = (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy
    } }
}
// trim
var x0 = R.w, y0 = R.h, x1 = -1, y1 = -1
for y in 0..<R.h { for x in 0..<R.w where R.p[y * R.w + x] > 0.05 { x0 = min(x0, x); y0 = min(y0, y); x1 = max(x1, x); y1 = max(y1, y) } }
x0 = max(0, x0 - pad); y0 = max(0, y0 - pad); x1 = min(R.w - 1, x1 + pad); y1 = min(R.h - 1, y1 + pad)
let ow = x1 - x0 + 1, oh = y1 - y0 + 1
var O = Img(w: ow, h: oh, c: 2), V = Img(w: ow, h: oh, c: 1)
for y in 0..<oh { for x in 0..<ow { let v = R.at(x0 + x, y0 + y); O.set(x, y, 0, 1); O.set(x, y, 1, v); V.p[y * ow + x] = 1 - v } }
saveImage(O, out + ".png"); saveImage(V, out + "-view.png")
print("\(out): \(ow)x\(oh), \(keep.count) group(s) of \(n)")
