import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers
import CoreText

// Float images, row 0 at the top.
struct Img {
    var w: Int, h: Int, c: Int
    var p: [Float]
    init(w: Int, h: Int, c: Int, fill: Float = 0) { self.w = w; self.h = h; self.c = c; p = [Float](repeating: fill, count: w * h * c) }
    @inline(__always) func at(_ x: Int, _ y: Int, _ k: Int = 0) -> Float { p[(y * w + x) * c + k] }
    @inline(__always) mutating func set(_ x: Int, _ y: Int, _ k: Int, _ v: Float) { p[(y * w + x) * c + k] = v }
    func channel(_ k: Int) -> Img { var o = Img(w: w, h: h, c: 1); for i in 0..<(w*h) { o.p[i] = p[i*c+k] }; return o }
}

func loadImage(_ path: String) -> Img {
    let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil)!
    let im = CGImageSourceCreateImageAtIndex(src, 0, nil)!
    let w = im.width, h = im.height
    let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                        space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.draw(im, in: CGRect(x: 0, y: 0, width: w, height: h))
    let d = ctx.data!.bindMemory(to: UInt8.self, capacity: w * h * 4)
    var o = Img(w: w, h: h, c: 4)
    for i in 0..<(w * h * 4) { o.p[i] = Float(d[i]) / 255 }
    // un-premultiply
    for i in 0..<(w * h) { let a = o.p[i*4+3]; if a > 0 && a < 1 { for k in 0..<3 { o.p[i*4+k] = min(1, o.p[i*4+k] / a) } } }
    return o
}

func luminance(_ im: Img) -> Img {
    var o = Img(w: im.w, h: im.h, c: 1)
    for i in 0..<(im.w * im.h) { o.p[i] = 0.2126 * im.p[i*im.c] + 0.7152 * im.p[i*im.c+1] + 0.0722 * im.p[i*im.c+2] }
    return o
}

// Writes 1 channel as gray, 2 as gray+alpha, 3 as RGB, 4 as RGBA (straight alpha).
func saveImage(_ im: Img, _ path: String, jpegQuality: Double? = nil) {
    let n = im.w * im.h
    var bytes = [UInt8](repeating: 0, count: n * im.c)
    for i in 0..<(n * im.c) { bytes[i] = UInt8(max(0, min(255, (im.p[i] * 255).rounded()))) }
    let space: CGColorSpace = (im.c <= 2) ? CGColorSpaceCreateDeviceGray() : CGColorSpace(name: CGColorSpace.sRGB)!
    var info: UInt32
    switch im.c {
    case 1: info = CGImageAlphaInfo.none.rawValue
    case 2: info = CGImageAlphaInfo.last.rawValue
    case 3: info = CGImageAlphaInfo.none.rawValue
    default: info = CGImageAlphaInfo.last.rawValue
    }
    let provider = CGDataProvider(data: Data(bytes) as CFData)!
    let cg = CGImage(width: im.w, height: im.h, bitsPerComponent: 8, bitsPerPixel: 8 * im.c, bytesPerRow: im.w * im.c,
                     space: space, bitmapInfo: CGBitmapInfo(rawValue: info), provider: provider, decode: nil,
                     shouldInterpolate: true, intent: .defaultIntent)!
    let type = jpegQuality != nil ? UTType.jpeg.identifier : UTType.png.identifier
    let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL, type as CFString, 1, nil)!
    var props: [CFString: Any] = [:]
    if let q = jpegQuality { props[kCGImageDestinationLossyCompressionQuality] = q }
    CGImageDestinationAddImage(dest, cg, props as CFDictionary)
    CGImageDestinationFinalize(dest)
}

// separable max / min filter (square window of radius r)
func rankFilter(_ im: Img, _ r: Int, max isMax: Bool) -> Img {
    var t = Img(w: im.w, h: im.h, c: 1), o = Img(w: im.w, h: im.h, c: 1)
    im.p.withUnsafeBufferPointer { s in t.p.withUnsafeMutableBufferPointer { d in
        for y in 0..<im.h { let row = y * im.w
            for x in 0..<im.w { var m = s[row + x]
                for k in Swift.max(0, x - r)...Swift.min(im.w - 1, x + r) { let v = s[row + k]; if isMax ? v > m : v < m { m = v } }
                d[row + x] = m } } } }
    t.p.withUnsafeBufferPointer { s in o.p.withUnsafeMutableBufferPointer { d in
        for y in 0..<im.h { for x in 0..<im.w { var m = s[y * im.w + x]
            for k in Swift.max(0, y - r)...Swift.min(im.h - 1, y + r) { let v = s[k * im.w + x]; if isMax ? v > m : v < m { m = v } }
            d[y * im.w + x] = m } } } }
    return o
}

// box blur, radius r, applied `passes` times (3 ≈ gaussian)
func boxBlur(_ im: Img, _ r: Int, passes: Int = 1) -> Img {
    if r <= 0 { return im }
    var a = im
    for _ in 0..<passes {
        var t = Img(w: a.w, h: a.h, c: a.c)
        for k in 0..<a.c {
            for y in 0..<a.h { var sum: Float = 0
                for x in -r...r { sum += a.at(Swift.min(Swift.max(x, 0), a.w - 1), y, k) }
                for x in 0..<a.w {
                    t.set(x, y, k, sum / Float(2 * r + 1))
                    sum += a.at(Swift.min(x + r + 1, a.w - 1), y, k) - a.at(Swift.max(x - r, 0), y, k)
                } }
        }
        var o = Img(w: a.w, h: a.h, c: a.c)
        for k in 0..<a.c {
            for x in 0..<a.w { var sum: Float = 0
                for y in -r...r { sum += t.at(x, Swift.min(Swift.max(y, 0), a.h - 1), k) }
                for y in 0..<a.h {
                    o.set(x, y, k, sum / Float(2 * r + 1))
                    sum += t.at(x, Swift.min(y + r + 1, a.h - 1), k) - t.at(x, Swift.max(y - r, 0), k)
                } }
        }
        a = o
    }
    return a
}

@inline(__always) func smoothstep(_ a: Float, _ b: Float, _ x: Float) -> Float { let t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// connected components of mask > 0.5 (8-connected); returns labels (0 = none) and count
func components(_ m: Img) -> ([Int32], Int) {
    var lab = [Int32](repeating: 0, count: m.w * m.h)
    var n: Int32 = 0
    var stack: [Int] = []
    for i in 0..<(m.w * m.h) where m.p[i] > 0.5 && lab[i] == 0 {
        n += 1; lab[i] = n; stack.append(i)
        while let j = stack.popLast() {
            let x = j % m.w, y = j / m.w
            for dy in -1...1 { for dx in -1...1 {
                let nx = x + dx, ny = y + dy
                if nx < 0 || ny < 0 || nx >= m.w || ny >= m.h { continue }
                let k = ny * m.w + nx
                if m.p[k] > 0.5 && lab[k] == 0 { lab[k] = n; stack.append(k) }
            } }
        }
    }
    return (lab, Int(n))
}

// draw helper: an RGB image as a CGContext so we can draw text/rects on it
func toContext(_ im: Img) -> CGContext {
    let ctx = CGContext(data: nil, width: im.w, height: im.h, bitsPerComponent: 8, bytesPerRow: im.w * 4,
                        space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    let d = ctx.data!.bindMemory(to: UInt8.self, capacity: im.w * im.h * 4)
    for i in 0..<(im.w * im.h) {
        for k in 0..<3 { d[i*4+k] = UInt8(max(0, min(255, im.p[i*im.c + (im.c >= 3 ? k : 0)] * 255))) }
        d[i*4+3] = 255
    }
    return ctx
}

func saveContext(_ ctx: CGContext, _ path: String) {
    let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, ctx.makeImage()!, nil); CGImageDestinationFinalize(dest)
}

func drawLabel(_ ctx: CGContext, _ s: String, x: Double, yTop: Double, size: Double = 13) {
    let font = CTFontCreateWithName("Helvetica-Bold" as CFString, size, nil)
    let attrs = [kCTFontAttributeName: font, kCTForegroundColorAttributeName: CGColor(red: 1, green: 0, blue: 0, alpha: 1)] as CFDictionary
    let line = CTLineCreateWithAttributedString(CFAttributedStringCreate(nil, s as CFString, attrs)!)
    ctx.textPosition = CGPoint(x: x, y: Double(ctx.height) - yTop - size)
    CTLineDraw(line, ctx)
}
