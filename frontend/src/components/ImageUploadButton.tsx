import { useState } from 'react';
import { Button, Upload } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_MB } from '../utils/constants';
import { feedback } from '../utils/feedback';

interface Props {
  label?: string;
  /** Función que sube el archivo a la API (avatar o portada). */
  onUpload: (file: File) => Promise<void>;
}

/**
 * Botón para elegir y subir una imagen. Valida tipo y tamaño ANTES de enviarla
 * (el backend vuelve a validar: nunca confiamos solo en el cliente).
 */
export function ImageUploadButton({ label = 'Subir imagen', onUpload }: Props) {
  const [uploading, setUploading] = useState(false);

  const beforeUpload = (file: File) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      feedback.error('Formato no permitido. Usá una imagen JPG, PNG o WEBP.', 'Imagen inválida');
      return Upload.LIST_IGNORE;
    }
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      feedback.error(
        `La imagen no puede superar los ${MAX_IMAGE_SIZE_MB} MB.`,
        'Imagen muy pesada',
      );
      return Upload.LIST_IGNORE;
    }
    setUploading(true);
    onUpload(file)
      .catch(() => undefined) // el error ya lo mostró el interceptor de axios
      .finally(() => setUploading(false));
    return false; // evitamos que AntD haga su propio upload: lo hacemos nosotros con axios
  };

  return (
    <Upload
      accept={ALLOWED_IMAGE_TYPES.join(',')}
      showUploadList={false}
      beforeUpload={beforeUpload}
    >
      <Button icon={<UploadOutlined />} loading={uploading}>
        {label}
      </Button>
    </Upload>
  );
}
