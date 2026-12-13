import { createId } from './model'

const photoAssets = new Map<string, string>()

export function registerPhotoAsset(file: File): { id: string; url: string } {
  const id = createId()
  const url = URL.createObjectURL(file)
  photoAssets.set(id, url)
  return { id, url }
}

export function getPhotoAssetUrl(id: string): string | undefined {
  return photoAssets.get(id)
}
