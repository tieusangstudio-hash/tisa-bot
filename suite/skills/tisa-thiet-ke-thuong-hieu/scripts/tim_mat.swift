// Dò khuôn mặt bằng Vision có sẵn trên macOS. In: x y w h (0..1, gốc trên-trái) cho từng mặt, mỗi dòng một mặt.
import Foundation
import Vision
import AppKit
let p = CommandLine.arguments[1]
guard let img = NSImage(contentsOfFile: p), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { exit(1) }
let rq = VNDetectFaceRectanglesRequest()
try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([rq])
for f in rq.results ?? [] {
    let b = f.boundingBox
    print(String(format: "%.4f %.4f %.4f %.4f", b.origin.x, 1 - b.origin.y - b.height, b.width, b.height))
}
