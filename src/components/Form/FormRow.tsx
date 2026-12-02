import React from 'react';
import { bindProps } from '../../util/bindProps';
import { hasOwn } from '../../util/hasOwn';
import CheckboxInput from '../Checkbox/CheckboxInput';
import FileInput from '../Input/FileInput';
import Input from '../Input/Input';
import StaticInput from '../Input/StaticInput';
import RadioInput from '../Radio/RadioInput';
import FormLabelGroup from './FormLabelGroup';

const gearsInputs = {
  checkbox: CheckboxInput,
  file: FileInput,
  radio: RadioInput,
  static: StaticInput,
};

type PropOrDefault<T extends {}, K extends PropertyKey, D = never> = K extends keyof T ? T[K] : D;
type ReactStrapInputTypes = NonNullable<React.ComponentProps<typeof Input>['type']>;
type InputTypes = ReactStrapInputTypes | keyof typeof gearsInputs;

function getInputByType<T extends InputTypes>(type: T) {
  return (
    hasOwn(gearsInputs, type)
      ? gearsInputs[type]
      : bindProps(Input, { type: type as ReactStrapInputTypes })
  ) as PropOrDefault<typeof gearsInputs, T, typeof Input>;
}

// RUM action names: "<Label> field <effect>", from what a click on the input does.
const MAX_ACTION_NAME_LENGTH = 48;
const effectsByInputType: Record<string, string> = {
  checkbox: 'toggles',
  date: 'opens calendar',
  email: 'focuses',
  file: 'opens file picker',
  number: 'focuses',
  password: 'focuses',
  radio: 'selects',
  search: 'focuses',
  select: 'opens options',
  tel: 'focuses',
  text: 'focuses',
  textarea: 'focuses',
  url: 'focuses',
};
// Matched by displayName so FormRow does not have to import (and bundle) these components.
const effectsByComponentName: Record<string, string> = {
  Combobox: 'opens options',
  CreditCardNumber: 'focuses',
  CurrencyInput: 'focuses',
  DateInput: 'opens calendar',
  MonthInput: 'opens calendar',
  Select: 'opens options',
};

function deriveActionName(label: React.ReactNode, type: unknown) {
  if (typeof label !== 'string' || !label.trim()) {
    return undefined;
  }
  const effect =
    typeof type === 'string'
      ? effectsByInputType[type]
      : effectsByComponentName[(type as { displayName?: string })?.displayName ?? ''];
  const name = effect && `${label.trim()} field ${effect}`;
  return name && name.length <= MAX_ACTION_NAME_LENGTH ? name : undefined;
}

function parseFeedback(feedback: unknown) {
  return feedback && typeof feedback === 'object'
    ? ([undefined, { error: feedback }] as const)
    : ([feedback, {}] as const);
}

type TypeProp = InputTypes | React.ElementType;
type InputComp<T extends TypeProp> = T extends InputTypes
  ? PropOrDefault<typeof gearsInputs, T, typeof Input>
  : T;

type BaseFormRowProps = {
  /**
   * RUM action name for the input; defaults to "<label> field <effect>" for string labels.
   * The label is used as given, so a caller whose label can hold customer text (a property,
   * person, or custom field name) must pass its own fixed `actionName` or `data-dd-action-name`.
   */
  actionName?: string;
  className?: string;
  children?: React.ReactNode;
  feedback?: any;
  hint?: string;
  id?: string;
  inline?: boolean;
  label?: React.ReactNode;
  labelSize?: React.ComponentProps<typeof FormLabelGroup>['labelSize'];
  required?: boolean;
  rowClassName?: string;
  size?: string;
  stacked?: boolean;
  validFeedback?: React.ReactNode;
  width?: React.ComponentProps<typeof FormLabelGroup>['width'];
};

type FormRowProps<T extends TypeProp> = Omit<
  React.ComponentProps<InputComp<T>>,
  keyof BaseFormRowProps | 'type'
> &
  BaseFormRowProps & { type?: T };

function FormRow<T extends TypeProp>({
  actionName,
  children,
  feedback = '',
  hint = '',
  id,
  inline,
  label = '',
  labelSize,
  required,
  rowClassName = '',
  size,
  stacked,
  type = 'text' as T,
  validFeedback,
  width,
  ...props
}: FormRowProps<T>) {
  const InputComponent = React.useMemo(
    () => (typeof type === 'string' ? getInputByType(type as InputTypes) : type),
    [type]
  ) as any;
  const [baseFeedback, childFeedback] = parseFeedback(feedback);
  const inputCouldHaveChildren = type === 'checkbox' || type === 'radio' || type === 'select';
  const validProps = inputCouldHaveChildren ? { valid: !!validFeedback, invalid: !!feedback } : {};
  const memoChildren = React.useMemo(
    () =>
      inputCouldHaveChildren
        ? React.Children.map(
            children,
            (child) =>
              React.isValidElement(child) &&
              React.cloneElement(child as React.ReactElement<any>, { type })
          )
        : undefined,
    [inputCouldHaveChildren, children, type]
  );

  return (
    <FormLabelGroup
      feedback={baseFeedback as React.ReactNode}
      hint={hint}
      inline={inline}
      inputId={id}
      label={label}
      labelSize={labelSize}
      required={required}
      rowClassName={rowClassName}
      size={size}
      stacked={stacked}
      validFeedback={validFeedback}
      width={width}
    >
      <InputComponent
        data-dd-action-name={actionName ?? deriveActionName(label, type)}
        id={id}
        size={size}
        aria-required={required}
        {...validProps}
        {...props}
        {...childFeedback}
      >
        {memoChildren}
      </InputComponent>
    </FormLabelGroup>
  );
}

export default FormRow;
