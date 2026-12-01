import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { actionNameFor, expectNoNameContains } from '../../tooling/actionNames';
import ComboboxItems from './ComboboxItems';
import ComboboxSelections from './ComboboxSelections';
import MultiSelectCombobox from './MultiSelectCombobox';

describe('<MultiSelectCombobox>', () => {
  it('can render the component in uncontrolled mode', () => {
    render(<MultiSelectCombobox options={[]} onChange={jest.fn()} />);
    expect(screen.getByText('Click to select an option...')).toBeInTheDocument();
  });

  it('can render the component in controlled mode', () => {
    render(
      <MultiSelectCombobox isOpen onToggle={jest.fn()}>
        <ComboboxSelections />
        <ComboboxItems />
      </MultiSelectCombobox>
    );
    expect(screen.getByText('Click to select an option...')).toBeInTheDocument();
  });
});

describe('<MultiSelectCombobox> RUM action names', () => {
  // Option labels are customer data.
  const CUSTOMER_OPTIONS = [
    { label: 'Leslie Knope', value: 1 },
    { label: '123 Main St', value: 2 },
    { label: 'Ann Perkins', value: 3 },
  ];

  function renderWithFilter(filterText: string) {
    render(
      <MultiSelectCombobox
        allowCreation
        initialSelections={[1]}
        onChange={jest.fn()}
        onCreateOption={(label: string) => {
          return { label, value: 4 };
        }}
        options={CUSTOMER_OPTIONS}
      />
    );
    fireEvent.change(screen.getByLabelText('Filter available items'), {
      target: { value: filterText },
    });
  }

  it('names items, selections, remove all and create', () => {
    renderWithFilter('Ron Swanson');
    fireEvent.change(screen.getByLabelText('Filter available items'), { target: { value: '' } });

    const items = screen.getAllByTestId('react-gears-comboboxitem-dropdownitem');
    expect(items).toHaveLength(2);
    items.forEach((item) => expect(actionNameFor(item)).toBe('Select option'));
    expect(actionNameFor(screen.getByTestId('react-gears-comboboxselection-badge'))).toBe(
      'Remove selection'
    );
    expect(actionNameFor(screen.getByTestId('react-gears-comboboxselections-button'))).toBe(
      'Remove all selections'
    );
  });

  it('names the create button without the typed text', () => {
    renderWithFilter('Ron Swanson');

    expect(actionNameFor(screen.getByText('Create Ron Swanson'))).toBe('Create option');
    expectNoNameContains(['Ron Swanson', 'Leslie Knope', '123 Main St', 'Ann Perkins']);
  });
});
