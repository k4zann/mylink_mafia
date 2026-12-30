// Cuts the subject out of a picture and crops to it: swift cutout.swift in.png out.png
// macOS Vision does it on this Mac without a download. Exits with 2 when it sees no subject.
import CoreImage
import Vision

let input = URL(fileURLWithPath: CommandLine.arguments[1])
let output = URL(fileURLWithPath: CommandLine.arguments[2])
let handler = VNImageRequestHandler(url: input)
let request = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([request])
guard let result = request.results?.first else { exit(2) }
let buffer = try result.generateMaskedImage(
    ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: true)
try CIContext().writePNGRepresentation(
    of: CIImage(cvPixelBuffer: buffer), to: output, format: .RGBA8,
    colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
