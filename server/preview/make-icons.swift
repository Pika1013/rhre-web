// 確認用のページ（開発者用アプリ）のアイコンを作る：いつものアイコンの下に赤い帯と「開発者用」の字。
//   swift server/preview/make-icons.swift icons/icon-1024.png server/preview/icons
// できたものは server/preview/icons に置き、deploy.sh が確認用のページの icons/ に上書きする（本番のアイコンは変えない）
import AppKit
import CoreText

let args = CommandLine.arguments
guard args.count >= 3,
      let src = NSImage(contentsOfFile: args[1]),
      let cg = src.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
  print("使い方: swift make-icons.swift 元のアイコン.png 出す場所")
  exit(1)
}
let outDir = args[2]
try? FileManager.default.createDirectory(atPath: outDir, withIntermediateDirectories: true)

let files: [(String, Int)] = [("icon-1024.png", 1024), ("icon-512.png", 512), ("icon-192.png", 192), ("icon-180.png", 180), ("favicon-32.png", 32)]
for (name, size) in files {
  let sz = CGFloat(size)
  let s = sz / 1024
  guard let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
                            space: CGColorSpace(name: CGColorSpace.sRGB)!,
                            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { exit(1) }
  ctx.interpolationQuality = .high
  ctx.draw(cg, in: CGRect(x: 0, y: 0, width: sz, height: sz))
  // 下の帯（ホーム画面の丸い角で少し欠けても字にかからない高さ）
  let bandH = (size < 100 ? 300 : 236) * s
  ctx.setFillColor(CGColor(srgbRed: 0.80, green: 0.16, blue: 0.16, alpha: 1))
  ctx.fill(CGRect(x: 0, y: 0, width: sz, height: bandH))
  // 字（小さすぎて読めない大きさでは帯だけ）
  if size >= 100 {
    let font = CTFontCreateWithName("HiraginoSans-W8" as CFString, 168 * s, nil)
    let attr = NSAttributedString(string: "開発者用", attributes: [
      NSAttributedString.Key(kCTFontAttributeName as String): font,
      NSAttributedString.Key(kCTForegroundColorAttributeName as String): CGColor(srgbRed: 1, green: 1, blue: 1, alpha: 1),
    ])
    let line = CTLineCreateWithAttributedString(attr)
    let b = CTLineGetBoundsWithOptions(line, .useGlyphPathBounds)
    ctx.textPosition = CGPoint(x: (sz - b.width) / 2 - b.minX, y: (bandH - b.height) / 2 - b.minY + 6 * s)
    CTLineDraw(line, ctx)
  }
  guard let out = ctx.makeImage(),
        let png = NSBitmapImageRep(cgImage: out).representation(using: .png, properties: [:]) else { exit(1) }
  try png.write(to: URL(fileURLWithPath: "\(outDir)/\(name)"))
  print("\(name) \(size)x\(size)")
}
