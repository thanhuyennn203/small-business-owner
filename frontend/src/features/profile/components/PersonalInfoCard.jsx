import { Alert, Button, Form, Input } from 'antd';
import { useEffect, useState } from 'react';
import {
  formatMemberSince,
  normalizePhone,
  profileNameValidationRules,
  profilePhoneValidationRules,
  validateProfileValues,
} from '../../../utils/profileHelpers';
import { MAX_NAME_LENGTH } from '../../../utils/validators';
import { ProfilePhotoField } from './ProfilePhotoField';
import styles from '../pages/ProfilePage.module.css';

function renderRequiredMark(label, { required }) {
  return (
    <>
      {label}
      {required && (
        <span className={styles.requiredMark} aria-hidden="true">
          *
        </span>
      )}
    </>
  );
}

export function PersonalInfoCard({ profile, isSaving, submitError, onClearSubmitError, onSave }) {
  const [form] = Form.useForm();
  const watchedName = Form.useWatch('name', form);
  const watchedPhone = Form.useWatch('phone', form);
  const [imageDraft, setImageDraft] = useState(undefined);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!profile) return;
    form.setFieldsValue({
      name: profile.name ?? '',
      phone: profile.phone ?? '',
    });
  }, [form, profile]);

  const savedName = (profile?.name ?? '').trim();
  const savedPhone = normalizePhone(profile?.phone ?? '');
  const currentName = typeof watchedName === 'string' ? watchedName : (profile?.name ?? '');
  const currentPhone = typeof watchedPhone === 'string' ? watchedPhone : (profile?.phone ?? '');

  const savedImage = profile?.image ?? null;
  const currentImage = imageDraft === undefined ? savedImage : imageDraft;
  const isImageDirty = imageDraft !== undefined && imageDraft !== savedImage;

  const isDirty =
    currentName.trim() !== savedName || normalizePhone(currentPhone) !== savedPhone || isImageDirty;
  const validationErrors = validateProfileValues({ name: currentName, phone: currentPhone });
  const isInputValid = Object.keys(validationErrors).length === 0;
  const isSaveDisabled = !isDirty || !isInputValid || isSaving || isUploading;

  const memberSince = formatMemberSince(profile?.created_at);

  const handleFinish = async (values) => {
    const saved = await onSave(isImageDirty ? { ...values, image: imageDraft } : values, form);
    if (saved) {
      setImageDraft(undefined);
      form.setFieldsValue({
        name: saved.name ?? '',
        phone: saved.phone ?? '',
      });
    }
  };

  return (
    <section className={styles.card} aria-labelledby="profile-personal-info-heading">
      <div className={styles.cardBody}>
        <div className={styles.leftColumn}>
          <h2 id="profile-personal-info-heading" className={styles.cardTitle}>
            Personal information
          </h2>

          <ProfilePhotoField
            name={profile?.name}
            value={currentImage}
            onChange={setImageDraft}
            onUploadingChange={setIsUploading}
            disabled={isSaving}
          />
        </div>

        <div className={styles.rightColumn}>
          {submitError && (
            <Alert
              type="error"
              showIcon
              title={submitError}
              className={styles.errorAlert}
              role="alert"
            />
          )}

          <Form
            form={form}
            layout="horizontal"
            labelAlign="start"
            colon={false}
            initialValues={{
              name: profile?.name ?? '',
              phone: profile?.phone ?? '',
            }}
            requiredMark={renderRequiredMark}
            onFinish={handleFinish}
            onValuesChange={onClearSubmitError}
            className={styles.form}
            validateTrigger={['onChange', 'onBlur', 'onSubmit']}
          >
            <Form.Item
              label="Full name"
              name="name"
              rules={profileNameValidationRules}
              required
              className={styles.formItem}
            >
              <Input
                className={styles.input}
                placeholder="e.g. Linh Tran"
                autoComplete="name"
                showCount
                maxLength={MAX_NAME_LENGTH}
                disabled={isSaving}
              />
            </Form.Item>

            <Form.Item
              label="Phone number"
              name="phone"
              rules={profilePhoneValidationRules}
              className={styles.formItem}
            >
              <Input
                className={styles.input}
                type="tel"
                inputMode="tel"
                placeholder="e.g. 0901 234 567"
                autoComplete="tel"
                disabled={isSaving}
              />
            </Form.Item>

            <Form.Item
              label="Email"
              htmlFor="profile-email"
              extra="This is your login account and cannot be changed."
              className={styles.formItem}
            >
              <Input
                id="profile-email"
                className={`${styles.input} ${styles.readOnlyInput}`}
                value={profile?.email || '—'}
                readOnly
                aria-readonly="true"
              />
            </Form.Item>

            <Form.Item
              label="Member since"
              htmlFor="profile-member-since"
              className={styles.formItem}
            >
              <Input
                id="profile-member-since"
                className={`${styles.input} ${styles.readOnlyInput}`}
                value={memberSince}
                readOnly
                aria-readonly="true"
              />
            </Form.Item>

            <div className={styles.actions}>
              <Button
                type="primary"
                htmlType="submit"
                loading={isSaving}
                disabled={isSaveDisabled}
                className={styles.saveButton}
              >
                Save changes
              </Button>
            </div>
          </Form>
        </div>
      </div>
    </section>
  );
}
