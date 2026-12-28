import {
  CheckOutlined,
  DownOutlined,
  ExclamationCircleOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { Button, DatePicker, Dropdown, Input, Popover } from 'antd';
import { useState } from 'react';
import { HISTORY_SORT, SORT_ORDER } from '../../../constants/stockTransaction';
import { HISTORY_DATE_FORMAT, parseHistoryDate } from '../../../utils/stockHistoryFilters';
import styles from './HistoryColumnFilters.module.css';

function OptionLabel({ label, sublabel, isSelected }) {
  return (
    <span className={styles.optionRow}>
      <span className={styles.optionText}>
        <span>{label}</span>
        {sublabel && <span className={styles.optionSublabel}>{sublabel}</span>}
      </span>
      {isSelected && <CheckOutlined className={styles.optionCheck} aria-hidden="true" />}
    </span>
  );
}

/**
 * Simple single-select column header filter (used for Type and Reason).
 * Matches Inventory's ColumnFilter design with active indicator.
 */
export function HistoryOptionFilter({ label, allLabel, options, value, onChange }) {
  const isActive = value !== undefined && value !== null && value !== '';

  const menuItems = [
    {
      key: '__all',
      label: <OptionLabel label={allLabel} isSelected={!isActive} />,
      className: !isActive ? styles.selectedMenuItem : undefined,
    },
    ...options.map((option) => ({
      key: String(option.value),
      label: <OptionLabel label={option.label} isSelected={value === option.value} />,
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
              onChange?.(undefined);
              return;
            }
            const selected = options.find((item) => String(item.value) === key);
            onChange?.(selected?.value ?? undefined);
          },
        }}
      >
        <Button
          type="text"
          size="small"
          className={`${styles.trigger} ${isActive ? styles.triggerActive : ''}`}
          aria-label={`Filter ${label}`}
          aria-pressed={isActive}
          icon={<DownOutlined />}
        />
      </Dropdown>
    </div>
  );
}

/**
 * Combined Sort + Date range (From / To) popover on the "Date & time" column header.
 */
export function HistoryDateFilter({
  from,
  to,
  sort,
  order,
  dateRangeError,
  onDateChange,
  onSortChange,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const isNewestSelected =
    (!sort || sort === HISTORY_SORT.CREATED_AT) && (!order || order === SORT_ORDER.DESC);
  const isOldestSelected = sort === HISTORY_SORT.CREATED_AT && order === SORT_ORDER.ASC;
  const hasDateFilter = Boolean(from || to);
  const isActive = hasDateFilter || isOldestSelected || Boolean(dateRangeError);

  const handleSelectSort = (nextOrder) => {
    if (nextOrder === SORT_ORDER.DESC) {
      onSortChange(undefined, undefined);
    } else {
      onSortChange(HISTORY_SORT.CREATED_AT, SORT_ORDER.ASC);
    }
    setIsOpen(false);
  };

  const content = (
    <div className={styles.popoverBody}>
      <div className={styles.section}>
        <span className={styles.sectionLabel}>Sort</span>
        <button
          type="button"
          className={`${styles.popoverItem} ${isNewestSelected ? styles.popoverItemSelected : ''}`}
          onClick={() => handleSelectSort(SORT_ORDER.DESC)}
        >
          <OptionLabel label="Newest first" isSelected={isNewestSelected} />
        </button>
        <button
          type="button"
          className={`${styles.popoverItem} ${isOldestSelected ? styles.popoverItemSelected : ''}`}
          onClick={() => handleSelectSort(SORT_ORDER.ASC)}
        >
          <OptionLabel label="Oldest first" isSelected={isOldestSelected} />
        </button>
      </div>

      <div className={styles.divider} />

      <div className={styles.section}>
        <div className={styles.sectionHeaderRow}>
          <span className={styles.sectionLabel}>Date range</span>
          {hasDateFilter && (
            <button
              type="button"
              className={styles.inlineClear}
              onClick={() => onDateChange(undefined, undefined)}
            >
              Clear
            </button>
          )}
        </div>

        <label className={styles.dateField}>
          <span className={styles.dateFieldLabel}>From</span>
          <DatePicker
            className={styles.datePicker}
            size="small"
            allowClear
            format={HISTORY_DATE_FORMAT}
            placeholder="YYYY-MM-DD"
            aria-label="From date"
            value={parseHistoryDate(from)}
            status={dateRangeError ? 'error' : undefined}
            getPopupContainer={(trigger) => trigger.parentElement}
            onChange={(date) =>
              onDateChange(date ? date.format(HISTORY_DATE_FORMAT) : undefined, to)
            }
          />
        </label>

        <label className={styles.dateField}>
          <span className={styles.dateFieldLabel}>To</span>
          <DatePicker
            className={styles.datePicker}
            size="small"
            allowClear
            format={HISTORY_DATE_FORMAT}
            placeholder="YYYY-MM-DD"
            aria-label="To date"
            value={parseHistoryDate(to)}
            status={dateRangeError ? 'error' : undefined}
            getPopupContainer={(trigger) => trigger.parentElement}
            onChange={(date) =>
              onDateChange(from, date ? date.format(HISTORY_DATE_FORMAT) : undefined)
            }
          />
        </label>

        {dateRangeError && (
          <div className={styles.popoverError} role="alert">
            <ExclamationCircleOutlined aria-hidden="true" />
            <span>{dateRangeError}</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className={styles.columnHeading}>
      <span>Date &amp; time</span>
      <Popover
        open={isOpen}
        onOpenChange={setIsOpen}
        trigger="click"
        placement="bottomLeft"
        content={content}
        classNames={{ root: styles.popover }}
      >
        <Button
          type="text"
          size="small"
          className={`${styles.trigger} ${isActive ? styles.triggerActive : ''} ${
            dateRangeError ? styles.triggerError : ''
          }`}
          aria-label="Filter and sort Date and time"
          aria-expanded={isOpen}
          icon={<DownOutlined />}
        />
      </Popover>
    </div>
  );
}

/**
 * Combined Sort + searchable Ingredient picker popover on the "Ingredient" column header.
 */
export function HistoryIngredientFilter({
  ingredients,
  selectedIngredient,
  isLoadingIngredient,
  ingredientId,
  sort,
  order,
  onIngredientChange,
  onSortChange,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [keyword, setKeyword] = useState('');

  const ingredientOptions = ingredients.map((item) => ({
    value: item.id,
    label: item.name,
    code: item.code ?? '',
  }));

  if (
    typeof ingredientId === 'number' &&
    !ingredientOptions.some((option) => option.value === ingredientId)
  ) {
    if (selectedIngredient) {
      ingredientOptions.unshift({
        value: selectedIngredient.id,
        label: selectedIngredient.isDeleted
          ? `${selectedIngredient.name} (Deleted)`
          : selectedIngredient.name,
        code: selectedIngredient.code ?? '',
      });
    } else if (!isLoadingIngredient) {
      ingredientOptions.unshift({
        value: ingredientId,
        label: `Ingredient #${ingredientId}`,
        code: '',
      });
    }
  }

  const normalizedKeyword = keyword.trim().toLowerCase();
  const visibleOptions = normalizedKeyword
    ? ingredientOptions.filter(
        (option) =>
          option.label.toLowerCase().includes(normalizedKeyword) ||
          option.code.toLowerCase().includes(normalizedKeyword)
      )
    : ingredientOptions;

  const isAscSelected = sort === HISTORY_SORT.INGREDIENT_NAME && order === SORT_ORDER.ASC;
  const isDescSelected = sort === HISTORY_SORT.INGREDIENT_NAME && order === SORT_ORDER.DESC;
  const hasIngredientFilter = typeof ingredientId === 'number';
  const isActive = hasIngredientFilter || isAscSelected || isDescSelected;

  const handleSelectSort = (nextOrder) => {
    onSortChange(HISTORY_SORT.INGREDIENT_NAME, nextOrder);
    setIsOpen(false);
  };

  const handleSelectIngredient = (nextId) => {
    onIngredientChange(nextId);
    setKeyword('');
    setIsOpen(false);
  };

  const handleOpenChange = (nextOpen) => {
    setIsOpen(nextOpen);
    if (!nextOpen) setKeyword('');
  };

  const content = (
    <div className={styles.popoverBody}>
      <div className={styles.section}>
        <span className={styles.sectionLabel}>Sort</span>
        <button
          type="button"
          className={`${styles.popoverItem} ${isAscSelected ? styles.popoverItemSelected : ''}`}
          onClick={() => handleSelectSort(SORT_ORDER.ASC)}
        >
          <OptionLabel label="Name A → Z" isSelected={isAscSelected} />
        </button>
        <button
          type="button"
          className={`${styles.popoverItem} ${isDescSelected ? styles.popoverItemSelected : ''}`}
          onClick={() => handleSelectSort(SORT_ORDER.DESC)}
        >
          <OptionLabel label="Name Z → A" isSelected={isDescSelected} />
        </button>
      </div>

      <div className={styles.divider} />

      <div className={styles.section}>
        <span className={styles.sectionLabel}>Filter by ingredient</span>
        <Input
          size="small"
          allowClear
          prefix={<SearchOutlined aria-hidden="true" />}
          placeholder="Search name or code..."
          aria-label="Search ingredients by name or code"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />

        <div className={styles.optionsList} role="listbox" aria-label="Ingredients">
          {!normalizedKeyword && (
            <button
              type="button"
              role="option"
              aria-selected={!hasIngredientFilter}
              className={`${styles.popoverItem} ${
                !hasIngredientFilter ? styles.popoverItemSelected : ''
              }`}
              onClick={() => handleSelectIngredient(undefined)}
            >
              <OptionLabel label="All ingredients" isSelected={!hasIngredientFilter} />
            </button>
          )}

          {visibleOptions.length === 0 ? (
            <span className={styles.emptySearch}>No matching ingredients</span>
          ) : (
            visibleOptions.map((option) => {
              const isSelected = ingredientId === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`${styles.popoverItem} ${
                    isSelected ? styles.popoverItemSelected : ''
                  }`}
                  onClick={() => handleSelectIngredient(option.value)}
                >
                  <OptionLabel
                    label={option.label}
                    sublabel={option.code}
                    isSelected={isSelected}
                  />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className={styles.columnHeading}>
      <span>Ingredient</span>
      <Popover
        open={isOpen}
        onOpenChange={handleOpenChange}
        trigger="click"
        placement="bottomLeft"
        content={content}
        classNames={{ root: styles.popover }}
      >
        <Button
          type="text"
          size="small"
          className={`${styles.trigger} ${isActive ? styles.triggerActive : ''}`}
          aria-label="Filter and sort Ingredient"
          aria-expanded={isOpen}
          icon={<DownOutlined />}
        />
      </Popover>
    </div>
  );
}
