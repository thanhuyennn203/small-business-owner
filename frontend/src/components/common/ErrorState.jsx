import { Alert, Button, Result } from 'antd';

export function ErrorState({ title = 'Something went wrong', error, onRetry }) {
  const errorMessage =
    typeof error === 'string' ? error : error?.message || 'An unexpected error occurred';
  const fieldErrors = Array.isArray(error?.errors) ? error.errors : [];

  return (
    <Result
      status="error"
      title={title}
      subTitle={errorMessage}
      extra={
        onRetry && (
          <Button type="primary" onClick={onRetry}>
            Try Again
          </Button>
        )
      }
    >
      {fieldErrors.length > 0 && (
        <Alert
          type="error"
          showIcon
          title="Validation details"
          description={
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {fieldErrors.map((item, index) => (
                <li key={`${item.field || 'error'}-${index}`}>
                  {item.field ? <strong>{item.field}: </strong> : null}
                  {item.message}
                </li>
              ))}
            </ul>
          }
        />
      )}
    </Result>
  );
}
