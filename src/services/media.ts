export interface MediaService { upload(): Promise<string> }
export class DisabledMediaService implements MediaService {
  async upload(): Promise<string> { throw new Error('La carga de fotografías estará disponible en una próxima versión.') }
}
export const mediaService: MediaService = new DisabledMediaService()
