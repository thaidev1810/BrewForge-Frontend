export const cloudinaryTestConfig = {
  enabled: import.meta.env.VITE_ENABLE_CLOUDINARY_TEST_UPLOAD === 'true',
  cloudName: String(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? '').trim(),
  preset: String(import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? '').trim(),
}
export const maxLessonVideoBytes = 20 * 1024 * 1024
export function uploadTestLessonVideo(file: File, signal: AbortSignal, progress: (value: number) => void): Promise<string> {
  const { enabled, cloudName, preset } = cloudinaryTestConfig
  if (!enabled || !/^[a-zA-Z0-9_-]+$/.test(cloudName) || !preset) return Promise.reject(new Error('Chưa cấu hình tải video thử nghiệm.'))
  if (!file.size || file.size > maxLessonVideoBytes || !/\.(mp4|mov|webm)$/i.test(file.name)) return Promise.reject(new Error('Chọn MP4, MOV hoặc WEBM không rỗng, tối đa 20 MB.'))
  return new Promise((resolve, reject) => {
    // Separate transport: no BrewForge interceptors, cookies or authorization header.
    const xhr = new XMLHttpRequest()
    const cancel = () => xhr.abort()
    const clean = () => signal.removeEventListener('abort', cancel)
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`)
    xhr.withCredentials = false
    xhr.upload.onprogress = event => { if (event.lengthComputable) progress(Math.round(event.loaded / event.total * 100)) }
    xhr.onerror = () => { clean(); reject(new Error('Không tải được video. Kiểm tra kết nối rồi thử lại có chủ ý.')) }
    xhr.onabort = () => { clean(); reject(new Error('Đã hủy gửi. Tệp có thể đã đến Cloudinary; không tự tải lại.')) }
    xhr.onload = () => {
      clean()
      try {
        const result = JSON.parse(xhr.responseText)
        if (xhr.status < 200 || xhr.status >= 300 || result.resource_type !== 'video') throw new Error()
        const url = new URL(result.secure_url)
        if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' || url.username || url.password || !url.pathname.startsWith('/' + cloudName + '/video/')) throw new Error()
        resolve(url.href)
      } catch { reject(new Error('Chưa nhận được video hợp lệ. Kiểm tra preset hoặc trạng thái xử lý trên Cloudinary trước khi thử lại.')) }
    }
    signal.addEventListener('abort', cancel, { once: true })
    if (signal.aborted) { clean(); reject(new Error('Đã hủy gửi.')); return }
    const body = new FormData(); body.append('file', file); body.append('upload_preset', preset)
    xhr.send(body)
  })
}
