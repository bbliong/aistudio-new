// The showcase migration moves the same Ido GLB from shared/ to project/showcase/.
export async function loadParkourAsset(loader, path) {
  try {
    return await loader.loadAsync(path)
  } catch (error) {
    if (error.response?.status !== 404) throw error
    return loader.loadAsync(path.replace('/project/showcase/', '/shared/'))
  }
}
