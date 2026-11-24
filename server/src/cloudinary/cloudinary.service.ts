import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  constructor(private readonly configService: ConfigService) {
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
    });
  }

  async subirImagen(
    archivo: Express.Multer.File,
    carpeta: string = 'red_social/perfiles',
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: carpeta,
          resource_type: 'image',
        },
        (error, resultado?: UploadApiResponse) => {
          if (error || !resultado) {
            return reject(
              new InternalServerErrorException(
                'error al subir la imagen a cloudinary',
              ),
            );
          }
          resolve(resultado.secure_url);
        },
      );

      uploadStream.end(archivo.buffer);
    });
  }
}
