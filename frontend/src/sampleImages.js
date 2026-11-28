/**
 * Generates sample test image blobs directly in-browser using HTML5 Canvas.
 * No external network requests needed; works 100% offline.
 */
export function generateSampleImage(type) {
  const canvas = document.createElement('canvas')
  canvas.width = 224
  canvas.height = 224
  const ctx = canvas.getContext('2d')

  if (type === 'ai_synthetic') {
    // Smooth, hyper-uniform gradient spirals characteristic of synthetic generators
    const grad = ctx.createRadialGradient(112, 112, 10, 112, 112, 150)
    grad.addColorStop(0, '#6366f1')
    grad.addColorStop(0.3, '#a855f7')
    grad.addColorStop(0.7, '#ec4899')
    grad.addColorStop(1, '#06b6d4')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 224, 224)

    // Smooth flowing curves
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
    ctx.lineWidth = 3
    for (let i = 0; i < 8; i++) {
      ctx.beginPath()
      ctx.arc(112, 112, 20 + i * 14, 0, Math.PI * 1.5)
      ctx.stroke()
    }
  } else if (type === 'real_photo') {
    // Natural grainy texture with realistic high-frequency sensor noise
    ctx.fillStyle = '#475569'
    ctx.fillRect(0, 0, 224, 224)

    // Add textured noise
    const imgData = ctx.getImageData(0, 0, 224, 224)
    const data = imgData.data
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 60
      data[i] = Math.min(255, Math.max(0, data[i] + noise))
      data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise))
      data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise))
    }
    ctx.putImageData(imgData, 0, 0)

    // Sharp realistic object silhouette
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.moveTo(30, 190)
    ctx.lineTo(80, 80)
    ctx.lineTo(130, 130)
    ctx.lineTo(170, 60)
    ctx.lineTo(210, 190)
    ctx.closePath()
    ctx.fill()
  } else {
    // Digital geometric illustration
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, 224, 224)

    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(30, 30, 70, 70)
    ctx.fillStyle = '#f43f5e'
    ctx.beginPath()
    ctx.arc(150, 150, 45, 0, Math.PI * 2)
    ctx.fill()
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      const file = new File([blob], `${type}_sample.jpg`, { type: 'image/jpeg' })
      resolve(file)
    }, 'image/jpeg', 0.95)
  })
}
