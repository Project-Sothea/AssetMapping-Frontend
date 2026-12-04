import type { Form, Pin } from '@assetmapping/shared-types';
import { MaterialIcons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { ScrollView, Alert, View, TouchableOpacity, StyleSheet } from 'react-native';
import { z } from 'zod';

import { getPinById } from '~/features/pins/services/PinService';
import { useTransferState } from '~/hooks/RealTimeSync/useTransferState';
import Spacer from '~/shared/components/ui/Spacer';
import { ErrorHandler } from '~/shared/utils/errorHandling';

import { useCreateForm } from '../hooks/useCreateForm';
import { useDeleteForm } from '../hooks/useDeleteForm';
import { useUpdateForm } from '../hooks/useUpdateForm';
import type { FormValues } from '../types';

import AcuteKnowledgeSection from './AcuteKnowledgeSection';
import ChronicKnowledgeSection from './ChronicKnowledgeSection';
import FormSection from './FormSection';
import FutureNeedsSection from './FutureNeedsSection';
import GeneralSection from './GeneralSection';
import HealthSection from './HealthSection';
import WaterSection from './WaterSection';

const formSchema = z.looseObject({
  dataCollectionDate: z.string().trim().min(1, 'Required'),
});

type FormEditorProps = {
  pinId: string;
  selectedForm: Form | null;
  onClose: () => void;
  isEditing: boolean;
  onToggleEdit?: (next: boolean) => void;
};

type SectionOrder = 'general' | 'health' | 'acute' | 'chronic' | 'water' | 'future';

// Set only on forms created with this questionnaire; older forms keep their own value.
export const DECEMBER_2026_QUESTIONNAIRE = 'dec-2026';

const formatCollectionDate = () =>
  new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export function FormEditor({
  pinId,
  selectedForm,
  onClose,
  isEditing,
  onToggleEdit,
}: FormEditorProps) {
  const { busy } = useTransferState();
  const { createFormAsync } = useCreateForm();
  const { updateFormAsync } = useUpdateForm();
  const { deleteFormAsync } = useDeleteForm();
  const [expandedSection, setExpandedSection] = useState<SectionOrder>('general');

  const isCreate = selectedForm === null;
  const parentId = selectedForm ? selectedForm.pinId : pinId;
  const [pin, setPin] = useState<Pin | null>(null);

  // The parent pin cannot change while its form is open, so read it once for display.
  useEffect(() => {
    let active = true;
    getPinById(parentId)
      .then((found) => active && setPin(found))
      .catch(() => active && setPin(null));
    return () => {
      active = false;
    };
  }, [parentId]);

  const defaults = useMemo((): FormValues => {
    if (!isCreate) {
      return {
        ...selectedForm!,
        dataCollectionDate:
          selectedForm!.dataCollectionDate ||
          selectedForm!.householdNumber ||
          selectedForm!.villageId ||
          formatCollectionDate(),
      };
    }
    return {
      pinId,
      questionnaireVersion: DECEMBER_2026_QUESTIONNAIRE,
      villageId: '',
      name: '',
      dataCollectionDate: formatCollectionDate(),
      householdNumber: '',
      gender: '',
      age: null,
      canAttendHealthScreening: null,
      conflictHealthcareAccess: '',
      conflictHealthManagement: '',
      conflictCleanWaterAccess: '',
      conflictCostOfLiving: '',
      longTermConditions: [],
      otherLongTermConditions: '',
      managementMethods: [],
      otherManagementMethods: '',
      conditionDifficultyReasons: [],
      otherConditionDifficultyReasons: '',
      selfCareActions: [],
      otherSelfCareActions: '',
      knowWhereToFindDoctor: '',
      otherKnowWhereToFindDoctor: '',
      transportToClinic: '',
      otherTransportToClinic: '',
      medicinePurchaseLocations: [],
      otherMedicinePurchaseLocations: '',
      povertyCardSchemeAwareness: '',
      otherPovertyCardSchemeAwareness: '',
      povertyCardNonUseReasons: '',
      toothBrushingFrequency: '',
      otherToothBrushingFrequency: '',
      toothbrushAndToothpasteSource: '',
      noToothbrushOrToothpasteReasons: [],
      otherNoToothbrushOrToothpasteReasons: '',
      diarrhoeaDefinition: [],
      otherDiarrhoeaDefinition: '',
      diarrhoeaActions: [],
      otherDiarrhoeaActions: '',
      commonColdSymptoms: [],
      otherCommonColdSymptoms: '',
      commonColdActions: [],
      otherCommonColdActions: '',
      mskInjuryDefinition: [],
      otherMskInjuryDefinition: '',
      mskInjuryActions: [],
      otherMskInjuryActions: '',
      hypertensionDefinition: [],
      otherHypertensionDefinition: '',
      hypertensionActions: [],
      otherHypertensionActions: '',
      healthyFoodFrequency: '',
      otherHealthyFoodFrequency: '',
      unhealthyFoodReasons: [],
      otherUnhealthyFoodReasons: '',
      highCholesterolDefinition: [],
      otherHighCholesterolDefinition: '',
      highCholesterolActions: [],
      otherHighCholesterolActions: '',
      diabetesDefinition: [],
      otherDiabetesDefinition: '',
      diabetesActions: [],
      otherDiabetesActions: '',
      otherLearningAreas: '',
      waterSources: [],
      otherWaterSources: '',
      unsafeWaterTypes: [],
      otherUnsafeWaterTypes: '',
      waterHealthConsequences: '',
      waterSocioeconomicConsequences: '',
      waterFilterAwareness: '',
      otherWaterFilterAwareness: '',
      waterFilterExperience: '',
      waterFilterNonUseReasons: [],
      otherWaterFilterNonUseReasons: '',
      handwashingAfterToilet: '',
      otherHandwashingAfterToilet: '',
      handwashingBeforeMeals: '',
      handwashingBeforeMealsReason: '',
      pressingHealthNeed: '',
      mostImpactfulConditionDescription: '',
      conditionManagementDifficulty: '',
      lastMedicalCareExperience: '',
      healthyLivingPractices: '',
      healthierEatingChangesNeeded: '',
      unsafeWaterHealthProblems: [],
      otherUnsafeWaterHealthProblems: '',
      unsafeWaterOtherDifficulties: '',
      previousVisitLearningRecall: '',
      previousVisitLearningApplication: '',
      previousVisitLearningBarriers: '',
      currentHealthConcern: '',
      futureHealthSupportRequested: '',
    };
  }, [isCreate, selectedForm, pinId]);

  const {
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, touchedFields },
  } = useForm<FormValues>({
    defaultValues: defaults,
    resolver: zodResolver(formSchema) as unknown as Resolver<FormValues>,
    mode: 'onBlur',
  });

  useEffect(() => {
    reset(defaults);
  }, [selectedForm, reset, defaults]);

  useEffect(() => {
    setExpandedSection('general');
    onToggleEdit?.(!selectedForm);
  }, [selectedForm, onToggleEdit]);

  const values = watch();
  const isDecemberForm = values.questionnaireVersion === DECEMBER_2026_QUESTIONNAIRE;

  const fieldErrors: Partial<Record<keyof FormValues, string>> = useMemo(() => {
    const next: Partial<Record<keyof FormValues, string>> = {};
    Object.entries(errors).forEach(([key, value]) => {
      if (value && typeof value === 'object' && 'message' in value && value.message) {
        next[key as keyof FormValues] = String(value.message);
      }
    });
    return next;
  }, [errors]);

  const touched: Partial<Record<keyof FormValues, boolean>> = useMemo(() => {
    const next: Partial<Record<keyof FormValues, boolean>> = {};
    Object.keys(touchedFields).forEach((key) => {
      next[key as keyof FormValues] = true;
    });
    return next;
  }, [touchedFields]);

  type SetFieldValue = (field: keyof FormValues, value: FormValues[keyof FormValues]) => void;

  const setFieldValue: SetFieldValue = (field, value) => {
    if (!isEditing || busy) return;
    setValue(field, value, { shouldValidate: true, shouldDirty: true, shouldTouch: true });
  };

  const handleChange =
    (field: keyof FormValues) =>
    (value: string | number | boolean | null): void => {
      setFieldValue(field, value as FormValues[keyof FormValues]);
    };

  const handleSubmitForm = async (vals: FormValues) => {
    try {
      const parentPinId = selectedForm ? selectedForm.pinId : pinId;
      if (typeof parentPinId !== 'string' || !parentPinId.trim()) {
        throw new Error(
          'Please reopen the pin before saving this form. Your answers are still here.'
        );
      }
      const isDecember = vals.questionnaireVersion === DECEMBER_2026_QUESTIONNAIRE;
      // December forms record the pin's household code and never mix it with the
      // collection date; older forms keep their original fallbacks.
      const dataCollectionDate = isDecember
        ? vals.dataCollectionDate?.trim() || ''
        : vals.dataCollectionDate?.trim() ||
          vals.householdNumber?.trim() ||
          vals.villageId?.trim() ||
          '';
      const householdNumber = isDecember
        ? (await getPinById(parentPinId))?.name?.trim() || vals.householdNumber?.trim() || null
        : vals.householdNumber?.trim() || dataCollectionDate;
      const submissionValues: FormValues = {
        ...vals,
        ...(isDecember && {
          otherKnowWhereToFindDoctor:
            vals.knowWhereToFindDoctor === 'yes' ? vals.otherKnowWhereToFindDoctor : null,
          povertyCardNonUseReasons:
            vals.povertyCardSchemeAwareness === 'do_not_use' ? vals.povertyCardNonUseReasons : null,
        }),
        // Relationship IDs come from the open record, not editable form state.
        pinId: parentPinId,
        name:
          vals.name?.trim() || (dataCollectionDate ? `Date collected ${dataCollectionDate}` : ''),
        dataCollectionDate,
        householdNumber,
        villageId: vals.villageId?.trim() || dataCollectionDate,
      };
      if (selectedForm) {
        await updateFormAsync({ id: selectedForm.id, values: submissionValues });
        Alert.alert('Saved on this device');
      } else {
        await createFormAsync(submissionValues);
        Alert.alert('Saved on this device');
      }
      onClose();
      onToggleEdit?.(!selectedForm);
    } catch (error) {
      const appError = ErrorHandler.handle(error, 'Failed to submit form');
      ErrorHandler.showAlert(appError, 'Error');
    }
  };

  const handleDelete = async () => {
    if (!selectedForm) return;
    try {
      await deleteFormAsync(selectedForm.id);
      Alert.alert('Deleted on this device', 'The deletion will be sent when you upload.');
      onClose();
      onToggleEdit?.(false);
    } catch (error) {
      const appError = ErrorHandler.handle(error, 'Failed to delete form');
      ErrorHandler.showAlert(appError, 'Error');
    }
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <FormSection
        title="General"
        isOpen={expandedSection === 'general'}
        onPress={() => setExpandedSection('general')}>
        <GeneralSection
          values={values}
          setFieldValue={setFieldValue}
          handleChange={handleChange}
          errors={fieldErrors}
          touched={touched}
          householdCode={isDecemberForm ? pin?.name : undefined}
          disabled={!isEditing || busy}
        />
      </FormSection>

      <FormSection
        title="A: General Health"
        isOpen={expandedSection === 'health'}
        onPress={() => setExpandedSection('health')}>
        <HealthSection
          values={values}
          setFieldValue={setFieldValue}
          handleChange={handleChange}
          isDecemberForm={isDecemberForm}
          disabled={!isEditing || busy}
        />
      </FormSection>

      <FormSection
        title="B: Acute Conditions Knowledge"
        isOpen={expandedSection === 'acute'}
        onPress={() => setExpandedSection('acute')}>
        <AcuteKnowledgeSection
          values={values}
          setFieldValue={setFieldValue}
          handleChange={handleChange}
          disabled={!isEditing || busy}
        />
      </FormSection>

      <FormSection
        title="C: Chronic Conditions Knowledge"
        isOpen={expandedSection === 'chronic'}
        onPress={() => setExpandedSection('chronic')}>
        <ChronicKnowledgeSection
          values={values}
          setFieldValue={setFieldValue}
          handleChange={handleChange}
          disabled={!isEditing || busy}
        />
      </FormSection>

      <FormSection
        title="D: Water"
        isOpen={expandedSection === 'water'}
        onPress={() => setExpandedSection('water')}>
        <WaterSection
          values={values}
          setFieldValue={setFieldValue}
          handleChange={handleChange}
          disabled={!isEditing || busy}
        />
      </FormSection>

      <FormSection
        title="E: Future Health Needs"
        isOpen={expandedSection === 'future'}
        onPress={() => setExpandedSection('future')}>
        <FutureNeedsSection
          values={values}
          handleChange={handleChange}
          disabled={!isEditing || busy}
        />
      </FormSection>

      {isEditing ? (
        <View style={styles.actionRow}>
          <TouchableOpacity
            disabled={busy}
            style={[styles.iconBtn, styles.save]}
            onPress={handleSubmit(handleSubmitForm)}>
            <MaterialIcons name="save" size={24} color="#fff" />
          </TouchableOpacity>
          {!isCreate && (
            <>
              <TouchableOpacity
                disabled={busy}
                onPress={handleDelete}
                style={[styles.iconBtn, styles.danger]}>
                <MaterialIcons name="delete" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onToggleEdit?.(false)}
                style={[styles.iconBtn, styles.muted]}>
                <MaterialIcons name="visibility" size={24} color="#111" />
              </TouchableOpacity>
            </>
          )}
        </View>
      ) : (
        !isCreate && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.iconBtn, styles.editBtn]}
              onPress={() => onToggleEdit?.(true)}>
              <MaterialIcons name="edit" size={24} color="#1d4ed8" />
            </TouchableOpacity>
          </View>
        )
      )}
      <Spacer />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
    gap: 8,
  },
  save: {
    backgroundColor: '#10b981',
  },
  iconBtn: {
    padding: 8,
    borderRadius: 10,
  },
  muted: {
    backgroundColor: '#e5e7eb',
  },
  danger: {
    backgroundColor: '#ef4444',
  },
  editBtn: {
    backgroundColor: '#e0ebff',
  },
});
