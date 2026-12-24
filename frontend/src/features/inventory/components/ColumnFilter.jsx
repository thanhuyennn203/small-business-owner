import { CheckOutlined, DownOutlined } from '@ant-design/icons';
import { Button, Dropdown } from 'antd';
import styles from './ColumnFilter.module.css';

export function ColumnFilter({ label, allLabel, options, value, onChange }) {
  const menuItems = [
    {
      key: '__all',
      label: <DropdownOptionLabel label={allLabel} isSelected={value == null} />,
      className: value == null ? styles.selectedMenuItem : undefined,
    },
    ...options.map((option) => ({
      key: option.key,
      label: <DropdownOptionLabel label={option.label} isSelected={value === option.value} />,
      className: value === option.value ? styles.selectedMenuItem : undefined,
    })),
  ];

  return (
    <div className={styles.columnHeading}>
      <span>{label}</span>
      <Dropdown
        classNames={{ root: styles.dropdown }}
        trigger={['click']}
        placement="bottomLeft"
        menu={{
          items: menuItems,
          onClick: ({ key }) => {
            if (key === '__all') {
              onChange?.(null);
              return;
            }
            const option = options.find((item) => item.key === key);
            onChange?.(option?.value ?? null);
          },
        }}
      >
        <Button
          type="text"
          size="small"
          className={styles.filterTrigger}
          aria-label={`Filter ${label}`}
          icon={<DownOutlined />}
        />
      </Dropdown>
    </div>
  );
}

function DropdownOptionLabel({ label, isSelected }) {
  return (
    <span className={styles.dropdownOption}>
      <span>{label}</span>
      {isSelected && <CheckOutlined className={styles.dropdownCheck} />}
    </span>
  );
}
