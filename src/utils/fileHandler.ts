import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

export interface FileData {
  name: string;
  size: number;
  uri: string;
  content?: string;
  mimeType?: string;
}

export const pickDocument = async (): Promise<FileData | null> => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['text/plain', 'application/json', 'text/csv', 'application/pdf'],
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const file = result.assets[0];
    
    if (file.size && file.size > 10 * 1024 * 1024) {
      throw new Error('File too large. Maximum size is 10MB.');
    }

    let content: string | undefined;
    if (file.mimeType?.startsWith('text/') || file.name.endsWith('.json') || file.name.endsWith('.csv')) {
      try {
        content = await FileSystem.readAsStringAsync(file.uri);
      } catch (e) {
        console.warn('Could not read file content:', e);
      }
    }

    return {
      name: file.name,
      size: file.size || 0,
      uri: file.uri,
      content,
      mimeType: file.mimeType,
    };
  } catch (error) {
    console.error('Document pick error:', error);
    throw error;
  }
};

export const pickImage = async (): Promise<FileData | null> => {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    const asset = result.assets[0];
    const fileInfo = await FileSystem.getInfoAsync(asset.uri);
    
    return {
      name: asset.uri.split('/').pop() || 'image.jpg',
      size: fileInfo.size || 0,
      uri: asset.uri,
      mimeType: 'image/jpeg',
    };
  } catch (error) {
    console.error('Image pick error:', error);
    throw error;
  }
};