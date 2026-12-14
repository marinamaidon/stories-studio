import { createId } from './model'
import type { StoryDocument } from './model'
import { loadPhotoAsset, savePhotoAsset } from './projectStorage'

const photoAssets = new Map<string, string>()
const pendingWrites = new Map<string, Promise<void>>()

export function registerPhotoAsset(file: File): { id: string; url: string } {
  const id = createId()
  const url = URL.createObjectURL(file)
  photoAssets.set(id, url)
  const write = savePhotoAsset(id, file).finally(() => pendingWrites.delete(id))
  pendingWrites.set(id, write)
  void write.catch(() => undefined)
  return { id, url }
}

export async function waitForPhotoAssets(): Promise<void> {
  await Promise.all([...pendingWrites.values()])
}

export async function restorePhotoAssets(document: StoryDocument): Promise<void> {
  const photos = document.layers.filter((layer) => layer.type === 'photo')
  await Promise.all(photos.map(async (photo) => {
    if (photoAssets.has(photo.assetId)) return
    const blob = await loadPhotoAsset(photo.assetId)
    if (blob) photoAssets.set(photo.assetId, URL.createObjectURL(blob))
  }))
}

export function getPhotoAssetUrl(id: string): string | undefined {
  return photoAssets.get(id)
}
