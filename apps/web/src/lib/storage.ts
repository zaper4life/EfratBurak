import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '@/firebase';

export type UploadProgressCallback = (progress: number) => void;

export async function uploadExerciseMedia(
  exerciseId: string,
  file: File,
  type: 'video' | 'image' | 'audio' | 'illustration',
  onProgress?: UploadProgressCallback
): Promise<string> {
  const ext = file.name.split('.').pop() ?? '';
  const fileName = `${type}_${Date.now()}.${ext}`;
  const storageRef = ref(storage, `exercises/${exerciseId}/${fileName}`);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      'state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress?.(Math.round(progress));
      },
      (error) => reject(error),
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        resolve(url);
      }
    );
  });
}

export async function deleteStorageFile(url: string): Promise<void> {
  try {
    const fileRef = ref(storage, url);
    await deleteObject(fileRef);
  } catch {
    // Ignore not-found errors
  }
}
