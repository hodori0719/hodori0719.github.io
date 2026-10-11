import Foundation
import CoreGraphics
// ink in.png outPrefix [maxR] [lo] [hi] [mergeR] [minArea]
// Separates dark ink from the (unevenly lit) white fabric: the fabric's brightness is
// estimated with a wide max filter, ink = how much darker than that a pixel is.
let a = CommandLine.arguments
let im = loadImage(a[1])
let pre = a[2]
let r = a.count > 3 ? Int(a[3])! : 28
let lo = a.count > 4 ? Float(a[4])! : 0.30
let hi = a.count > 5 ? Float(a[5])! : 0.60
let mergeR = a.count > 6 ? Int(a[6])! : 7
let minArea = a.count > 7 ? Int(a[7])! : 150
let L = luminance(im)
let bg = boxBlur(rankFilter(L, r, max: true), r, passes: 2)
var A = Img(w: L.w, h: L.h, c: 1)
for i in 0..<(L.w * L.h) { let d = max(0, min(1, 1 - L.p[i] / max(bg.p[i], 0.05))); A.p[i] = smoothstep(lo, hi, d) }
var inkView = A; for i in 0..<inkView.p.count { inkView.p[i] = 1 - A.p[i] }
saveImage(inkView, pre + "-ink.png")
saveImage(A, pre + "-alpha.png")
var M = A; for i in 0..<M.p.count { M.p[i] = A.p[i] > 0.5 ? 1 : 0 }
let Md = rankFilter(M, mergeR, max: true)
let (lab, n) = components(Md)
var box = [(Int, Int, Int, Int, Int)](repeating: (Int.max, Int.max, -1, -1, 0), count: n + 1)
for y in 0..<L.h { for x in 0..<L.w { let l = Int(lab[y * L.w + x]); if l == 0 { continue }
    var b = box[l]; b.0 = min(b.0, x); b.1 = min(b.1, y); b.2 = max(b.2, x); b.3 = max(b.3, y); if M.p[y * L.w + x] > 0.5 { b.4 += 1 }; box[l] = b } }
let ctx = toContext(inkView)
ctx.setStrokeColor(CGColor(red: 1, green: 0, blue: 0, alpha: 0.8)); ctx.setLineWidth(1)
var out: [[Int]] = []
for l in 1...max(1, n) where n > 0 {
    let b = box[l]; if b.4 < minArea { continue }
    out.append([l, b.0, b.1, b.2 - b.0 + 1, b.3 - b.1 + 1, b.4])
    ctx.stroke(CGRect(x: b.0, y: L.h - 1 - b.3, width: b.2 - b.0 + 1, height: b.3 - b.1 + 1))
    drawLabel(ctx, "\(l)", x: Double(b.0), yTop: Double(b.1) - 12, size: 11)
}
saveContext(ctx, pre + "-boxes.png")
let json = try! JSONSerialization.data(withJSONObject: out)
try! json.write(to: URL(fileURLWithPath: pre + "-boxes.json"))
print("components:", out.count)
