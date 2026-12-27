import { PictureOutlined } from '@ant-design/icons';
import { getImageUrl } from '../../utils/imageUrl';
import styles from './Thumbnail.module.css';

// Small square picture for table rows; shows the default icon when there is no image
export function Thumbnail({ src, size = 32 }) {
  return (
    <span className={styles.thumbnail} style={{ width: size, height: size }} aria-hidden="true">
      {src ? <img src={getImageUrl(src)} alt="" /> : <PictureOutlined />}
    </span>
  );
}
