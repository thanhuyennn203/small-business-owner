import { useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/layout/PageHeader';

// Temporary: the full page is built in the next steps
export function CategoryDetailPage() {
  const { id } = useParams();

  return <PageHeader title="Category details" description={`Category id: ${id}`} />;
}
