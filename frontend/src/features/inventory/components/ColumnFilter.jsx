import { CheckOutlined, DownOutlined } from "@ant-design/icons";
import { Button, Dropdown } from "antd";
import styles from './ColumnFilter.module.css';

export function ColumnFilter({ label, allLabel, options }) {
  const menuItems = [
    {
      key: '__all',
      label: <DropdownOptionLabel label={allLabel} isSelected />,
      className: styles.selectedMenuItem,
    },
    ...options.map((option) => ({
      key: option.key,
      label: <DropdownOptionLabel label={option.label} />,
    })),
  ];

  return (
    <div className={styles.columnHeading}>
      <span>{label}</span>
      <Dropdown
        classNames={{ root: styles.dropdown }}
        trigger={['click']}
        placement="bottomLeft"
        menu={{ items: menuItems }}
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
    <span className={`${styles.dropdownOption} ${isSelected ? styles.selectedOption : ''}`}>
      <span>{label}</span>
      {isSelected && <CheckOutlined className={styles.dropdownCheck} />}
    </span>
  );
}
