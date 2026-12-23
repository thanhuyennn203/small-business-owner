import { ClearOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { Button, DatePicker, Select } from 'antd';
import {
  getHistoryReasonOptions,
  isReasonValidForType,
  TRANSACTION_TYPE_OPTIONS,
} from '../../../constants/stockTransaction';
import { HISTORY_DATE_FORMAT, parseHistoryDate } from '../../../utils/stockHistoryFilters';
import styles from './StockHistory.module.css';

export function StockHistoryFilters({
  ingredients,
  selectedIngredient,
  isLoadingIngredient,
  filters,
  hasFilters,
  dateRangeError,
  onFiltersChange,
  onClearFilters,
}) {
  const ingredientOptions = ingredients.map((item) => ({
    value: item.id,
    label: item.name,
    code: item.code ?? '',
  }));

  if (
    typeof filters.ingredientId === 'number' &&
    !ingredientOptions.some((option) => option.value === filters.ingredientId)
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
        value: filters.ingredientId,
        label: `Ingredient #${filters.ingredientId}`,
        code: '',
      });
    }
  }

  const reasonOptions = getHistoryReasonOptions(filters.type);

  const handleIngredientChange = (value) => {
    onFiltersChange({
      ...filters,
      ingredientId: value ?? undefined,
    });
  };

  const handleTypeChange = (nextType) => {
    const type = nextType ?? undefined;
    const nextReason = isReasonValidForType(type, filters.reason) ? filters.reason : undefined;
    onFiltersChange({
      ...filters,
      type,
      reason: nextReason,
    });
  };

  const handleReasonChange = (value) => {
    onFiltersChange({
      ...filters,
      reason: value ?? undefined,
    });
  };

  const handleFromDateChange = (date) => {
    onFiltersChange({
      ...filters,
      from: date ? date.format(HISTORY_DATE_FORMAT) : undefined,
    });
  };

  const handleToDateChange = (date) => {
    onFiltersChange({
      ...filters,
      to: date ? date.format(HISTORY_DATE_FORMAT) : undefined,
    });
  };

  return (
    <section className={styles.toolbar} aria-label="Stock history filters">
      <div className={styles.filterRow}>
        <Select
          className={styles.filterIngredient}
          allowClear
          showSearch={{
            filterOption: (input, option) => {
              const keyword = input.trim().toLowerCase();
              if (!keyword) return true;
              return (
                String(option?.label ?? '')
                  .toLowerCase()
                  .includes(keyword) ||
                String(option?.code ?? '')
                  .toLowerCase()
                  .includes(keyword)
              );
            },
          }}
          placeholder="All ingredients"
          aria-label="Filter by ingredient"
          value={typeof filters.ingredientId === 'number' ? filters.ingredientId : undefined}
          options={ingredientOptions}
          optionRender={(option) => (
            <div className={styles.selectOption}>
              <span>{option.data.label}</span>
              {option.data.code && (
                <span className={styles.selectOptionCode}>{option.data.code}</span>
              )}
            </div>
          )}
          onChange={handleIngredientChange}
        />

        <Select
          className={styles.filterType}
          allowClear
          placeholder="All types"
          aria-label="Filter by transaction type"
          value={filters.type}
          options={TRANSACTION_TYPE_OPTIONS}
          onChange={handleTypeChange}
        />

        <Select
          className={styles.filterReason}
          allowClear
          placeholder="All reasons"
          aria-label="Filter by reason"
          value={filters.reason}
          options={reasonOptions}
          onChange={handleReasonChange}
        />

        <DatePicker
          className={styles.filterDate}
          allowClear
          format={HISTORY_DATE_FORMAT}
          placeholder="From date"
          aria-label="From date"
          value={parseHistoryDate(filters.from)}
          status={dateRangeError ? 'error' : undefined}
          onChange={handleFromDateChange}
        />

        <DatePicker
          className={styles.filterDate}
          allowClear
          format={HISTORY_DATE_FORMAT}
          placeholder="To date"
          aria-label="To date"
          value={parseHistoryDate(filters.to)}
          status={dateRangeError ? 'error' : undefined}
          onChange={handleToDateChange}
        />

        {hasFilters && (
          <Button icon={<ClearOutlined />} onClick={onClearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {dateRangeError && (
        <div className={styles.filterError} role="alert">
          <ExclamationCircleOutlined aria-hidden="true" />
          <span>{dateRangeError}</span>
        </div>
      )}
    </section>
  );
}
