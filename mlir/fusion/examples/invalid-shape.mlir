module {
  func.func @matmul(%a: tensor<1x2x3xf32>,
                    %w: tensor<1x5x4xf32>) -> tensor<1x2x4xf32> {
    %c = tosa.matmul %a, %w
      : (tensor<1x2x3xf32>, tensor<1x5x4xf32>) -> tensor<1x2x4xf32>
    return %c : tensor<1x2x4xf32>
  }
}
