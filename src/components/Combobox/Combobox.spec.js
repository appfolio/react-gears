import assert from 'assert';
import { render, fireEvent, cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import sinon from 'sinon';
import { assertAccessible } from '../../tooling/a11yHelpers';
import { actionNameFor, expectNoNameContains } from '../../tooling/actionNames';
import Combobox from './Combobox';

const OPTIONS = [
  { label: 'R2-D2', value: 1 },
  { label: 'BB8', value: 2 },
  { label: 'D-O', value: 3 },
  { label: 'CP3O', value: 4 },
];

describe('<Combobox />', () => {
  afterEach(cleanup);

  it('should be accessible', async () => {
    await assertAccessible(<Combobox options={OPTIONS} />);
  });

  it('should render with empty options array', () => {
    const combobox = render(<Combobox options={[]} />);
    combobox.getByTestId('react-gears-combobox-input');
  });

  it('should show options when focused', () => {
    const combobox = render(<Combobox options={OPTIONS} />);
    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );

    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );
  });

  it('should pass inputClassName to Input', () => {
    const innerClassName = 'js-no-autofocus';
    const combobox = render(<Combobox options={OPTIONS} inputClassName={innerClassName} />);

    assert(combobox.getByTestId('react-gears-combobox-input').classList.contains(innerClassName));
  });

  it('should have "search" as default Input type', () => {
    const combobox = render(<Combobox options={[]} />);
    const input = combobox.getByTestId('react-gears-combobox-input');

    assert.strictEqual(input.type, 'search');
  });

  it('should pass type to Input', () => {
    const combobox = render(<Combobox options={[]} type="text" />);
    const input = combobox.getByTestId('react-gears-combobox-input');

    assert.strictEqual(input.type, 'text');
  });

  it('should show all options when there is a selected option', () => {
    const combobox = render(<Combobox options={OPTIONS} value={OPTIONS[0]} />);
    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);

    OPTIONS.forEach((o) => {
      combobox.getByText(o.label);
    });
  });

  it('should call onChange when value changes', () => {
    const mockOnChange = sinon.spy();
    const combobox = render(<Combobox options={OPTIONS} onChange={mockOnChange} />);

    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);

    const option = combobox.getByText('D-O');
    fireEvent.mouseDown(option);

    sinon.assert.called(mockOnChange);
    sinon.assert.calledWith(mockOnChange, OPTIONS[2].value);
  });

  it('should close menu on blur', () => {
    const combobox = render(<Combobox options={OPTIONS} />);

    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );

    fireEvent.blur(input);

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );
  });

  it('should not close menu when menu container is focused', () => {
    const combobox = render(<Combobox options={OPTIONS} />);
    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);
    const dropdown = combobox.getByTestId('react-gears-combobox-dropdown');
    const menu = combobox.getByTestId('react-gears-combobox-dropdownmenu');
    fireEvent.blur(dropdown, { relatedTarget: menu });

    expect(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden')
    ).toEqual('false');
  });

  it('should close menu on blur of caret button', () => {
    const combobox = render(<Combobox options={OPTIONS} />);

    const caret = combobox.getByTestId('react-gears-combobox-button');
    fireEvent.mouseDown(caret);

    assert.strictEqual(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );

    fireEvent.blur(caret);

    assert.strictEqual(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );
  });

  it('should blur input on close', () => {
    const combobox = render(<Combobox options={OPTIONS} />);
    const input = combobox.getByTestId('react-gears-combobox-input');
    input.focus();

    let option = combobox.getByText('D-O');
    fireEvent.mouseDown(option);

    input.focus();

    const sandbox = sinon.createSandbox();
    sandbox.spy(input, 'blur');

    option = combobox.getByText('D-O');
    fireEvent.mouseDown(option);

    assert(input.blur.calledOnce);

    sandbox.restore();
  });

  it('should navigate options by up/down keys', () => {
    const combobox = render(<Combobox options={OPTIONS} />);

    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);

    assert(combobox.getByText('R2-D2').classList.contains('active'));

    fireEvent.keyDown(input, { key: 'ArrowDown', code: 40 });

    assert(combobox.getByText('BB8').classList.contains('active'));
    assert(!combobox.getByText('R2-D2').classList.contains('active'));

    fireEvent.keyDown(input, { key: 'ArrowUp', code: 37 });

    assert(!combobox.getByText('BB8').classList.contains('active'));
    assert(combobox.getByText('R2-D2').classList.contains('active'));
  });

  it('should support object values', () => {
    const combobox = render(
      <Combobox
        options={[
          { label: 'foo', value: { id: 1 } },
          { label: 'bar', value: { id: 2 } },
        ]}
        value={{ id: 2 }}
      />
    );

    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.click(input);

    assert.strictEqual(input.value, 'bar');
  });

  it('should select an option using the enter key', () => {
    const mockOnChange = sinon.spy();
    const combobox = render(<Combobox options={OPTIONS} onChange={mockOnChange} />);

    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown', code: 40 });

    assert(combobox.getByText('BB8').classList.contains('active'));

    fireEvent.keyDown(input, { key: 'Enter', code: 13 });

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );
    sinon.assert.called(mockOnChange);
    sinon.assert.calledWith(mockOnChange, OPTIONS[1].value);
  });

  it('should select an option with left-click only', () => {
    const mockOnChange = sinon.spy();
    const combobox = render(<Combobox options={OPTIONS} onChange={mockOnChange} />);
    const input = combobox.getByTestId('react-gears-combobox-input');

    fireEvent.focus(input);
    assert.strictEqual(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );

    const option = combobox.getByText('D-O');
    fireEvent.mouseDown(option, { button: 2 });
    assert.strictEqual(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );

    fireEvent.mouseDown(option);
    assert.strictEqual(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );
  });

  it('should deselect option on backspace', () => {
    let value;
    const mockOnChange = (v) => {
      value = v;
    };
    let combobox = render(<Combobox options={OPTIONS} onChange={mockOnChange} value={value} />);
    let input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);

    const option = combobox.getByText('D-O');
    fireEvent.mouseDown(option);

    assert.equal(OPTIONS[2].value, value);

    cleanup();
    combobox = render(<Combobox options={OPTIONS} onChange={mockOnChange} value={value} />);
    input = combobox.getByTestId('react-gears-combobox-input');

    fireEvent.mouseDown(input);
    fireEvent.keyDown(input, { key: 'Backspace', code: 8 });

    assert.equal(undefined, value);
  });

  it('should open options with down key', () => {
    const combobox = render(<Combobox options={OPTIONS} />);

    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );

    const caret = combobox.getByTestId('react-gears-combobox-button');
    fireEvent.mouseDown(caret);

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );

    fireEvent.keyDown(input, { key: 'ArrowDown', code: 40 });

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );
  });

  it('should open options if input is left-clicked', async () => {
    const combobox = render(<Combobox options={OPTIONS} value={3} />);

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );

    const input = combobox.getByTestId('react-gears-combobox-input');

    fireEvent.mouseDown(input, { button: 2 });
    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );

    fireEvent.mouseDown(input);
    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );
  });

  it('should open/close options with dropdown toggle', () => {
    const combobox = render(<Combobox options={OPTIONS} />);

    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );

    const caret = combobox.getByTestId('react-gears-combobox-button');
    fireEvent.mouseDown(caret);

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );

    fireEvent.mouseDown(caret);

    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );
  });

  it('should open options with dropdown toggle left-click only', () => {
    const combobox = render(<Combobox options={OPTIONS} />);
    const caret = combobox.getByTestId('react-gears-combobox-button');
    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );

    fireEvent.mouseDown(caret, { button: 2 });
    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'true'
    );

    fireEvent.mouseDown(caret);
    assert.equal(
      combobox.getByTestId('react-gears-combobox-dropdownmenu').getAttribute('aria-hidden'),
      'false'
    );
  });

  it('can render the dropdown menu inside a portal', async () => {
    render(<Combobox options={OPTIONS} portalEl={document.body} />);
    const toggle = await screen.findByTestId('react-gears-combobox-button');
    await userEvent.click(toggle);
    const dropdown = await screen.findByTestId('react-gears-combobox-dropdownmenu');

    expect(dropdown.parentElement).toEqual(document.body);

    expect(
      within(await screen.findByTestId('react-gears-combobox-dropdown')).queryByTestId(
        'react-gears-combobox-dropdownmenu'
      )
    ).toBeNull();
  });

  describe('default filterOptions ', () => {
    it('should filter by input (case insensitive)', () => {
      const combobox = render(<Combobox options={OPTIONS} />);

      const input = combobox.getByTestId('react-gears-combobox-input');
      fireEvent.focus(input);

      fireEvent.change(input, { target: { value: 'bb8' } });

      assert(combobox.queryByText('D-O').classList.contains('visually-hidden'));
      assert(combobox.getByText('BB8').classList.contains('active'));
    });

    it('should update filtered options when input is updated', () => {
      const combobox = render(<Combobox options={OPTIONS} />);

      const input = combobox.getByTestId('react-gears-combobox-input');
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: 'd2' } });

      assert(combobox.queryByText('D-O').classList.contains('visually-hidden'));
      assert(combobox.getByText('R2-D2'));

      fireEvent.change(input, { target: { value: 'd' } });

      assert(combobox.getByText('D-O'));
      assert(combobox.getByText('R2-D2'));
    });
  });

  it('should support grouped options', () => {
    const groupedOptions = [
      { label: 'Droids', options: OPTIONS },
      {
        label: 'Ships',
        options: [
          { label: 'X-Wing', value: 'xwing' },
          { label: 'Millenium Falcon', value: 'falcon' },
        ],
      },
    ];

    const combobox = render(<Combobox options={groupedOptions} />);

    const input = combobox.getByTestId('react-gears-combobox-input');
    fireEvent.focus(input);

    const droidLabel = combobox.getByText('Droids');
    assert(droidLabel.classList.contains('dropdown-header'));

    groupedOptions[0].options.forEach(async (o) => {
      await combobox.findByText(o.label);
    });

    const shipsLabel = combobox.getByText('Ships');
    assert(shipsLabel.classList.contains('dropdown-header'));

    groupedOptions[1].options.forEach(async (o) => {
      await combobox.findByText(o.label);
    });
  });

  describe('creatable options', () => {
    it('should support creating options', () => {
      const mockOnChange = sinon.spy();

      const onCreateObj = { onCreate: (s) => s };
      const mockOnCreate = sinon.spy(onCreateObj, 'onCreate');

      const combobox = render(
        <Combobox options={OPTIONS} onChange={mockOnChange} onCreate={mockOnCreate} />
      );

      const input = combobox.getByTestId('react-gears-combobox-input');
      fireEvent.focus(input);

      userEvent.type(input, 'new option');
      userEvent.keyboard('[Enter]');

      sinon.assert.calledWith(mockOnCreate, 'new option');
      sinon.assert.calledWith(mockOnChange, 'new option');
    });

    it('should validate creatable options', () => {
      const mockOnChange = sinon.spy();

      const onCreateObj = { onCreate: (s) => s };
      const mockOnCreate = sinon.spy(onCreateObj, 'onCreate');

      const combobox = render(
        <Combobox
          options={OPTIONS}
          onChange={mockOnChange}
          onCreate={mockOnCreate}
          isValidNewOption={(s) => s === 'foobar'}
        />
      );

      const input = combobox.getByTestId('react-gears-combobox-input');

      userEvent.type(input, 'new option');

      let newOptionButton = combobox.getByTestId(
        'react-gears-combobox-dropdownitem-create-new-option'
      );

      assert(newOptionButton.hasAttribute('disabled'));

      input.setSelectionRange(0, 'new option'.length);
      userEvent.type(input, 'foobar');

      newOptionButton = combobox.getByTestId('react-gears-combobox-dropdownitem-create-new-option');

      assert(!newOptionButton.hasAttribute('disabled'));
    });
  });

  describe('multiselect', () => {
    it('should render multiple values as buttons to remove the option', () => {
      const combobox = render(<Combobox options={OPTIONS} value={[1, 2]} multi />);

      combobox.getByLabelText(`Remove option: ${OPTIONS[0].value}`);
      combobox.getByLabelText(`Remove option: ${OPTIONS[1].value}`);
    });

    it('should remove last selected option if input is empty and backspace is pressed', () => {
      let value;
      const mockOnChange = (v) => {
        value = v;
      };
      let combobox = render(
        <Combobox options={OPTIONS} onChange={mockOnChange} value={value} multi />
      );
      let input = combobox.getByTestId('react-gears-combobox-input');
      fireEvent.focus(input);

      const option1 = combobox.getByText('D-O');
      fireEvent.mouseDown(option1);

      cleanup();
      combobox = render(<Combobox options={OPTIONS} onChange={mockOnChange} value={value} multi />);

      const option2 = combobox.getByText('BB8');
      fireEvent.mouseDown(option2);

      assert.deepStrictEqual(value, [OPTIONS[2].value, OPTIONS[1].value]);

      cleanup();
      combobox = render(<Combobox options={OPTIONS} onChange={mockOnChange} value={value} multi />);
      input = combobox.getByTestId('react-gears-combobox-input');

      fireEvent.keyDown(input, { key: 'Backspace', code: 8 });

      assert.deepStrictEqual(value, [OPTIONS[2].value]);
    });

    it('should remove option if option badge is clicked', () => {
      let value = [1, 2];
      const mockOnChange = (v) => {
        value = v;
      };
      const combobox = render(
        <Combobox options={OPTIONS} value={value} onChange={mockOnChange} multi />
      );

      const removeOptionButton = combobox.getByLabelText(`Remove option: ${OPTIONS[0].value}`);
      fireEvent.click(removeOptionButton);

      assert.deepStrictEqual(value, [2]);
    });

    it('should be able to remove remove all options', () => {
      let value = [1, 2];
      const mockOnChange = (v) => {
        value = v;
      };
      const combobox = render(
        <Combobox options={OPTIONS} value={value} onChange={mockOnChange} multi />
      );

      const removeOptionButton = combobox.getByLabelText('Remove all selected options');
      fireEvent.click(removeOptionButton);

      assert.deepStrictEqual(value, []);
    });

    it('should remove invalid option from value', () => {
      let value = [1, 2, 999];
      const mockOnChange = (v) => {
        value = v;
      };
      render(<Combobox options={OPTIONS} value={value} onChange={mockOnChange} multi />);

      const removeOptionButtonOne = screen.getByRole('button', {
        name: /remove option: 1/i,
      });
      within(removeOptionButtonOne).getByText(/r2-d2/i);

      const removeOptionButtonTwo = screen.getByRole('button', {
        name: /remove option: 2/i,
      });
      within(removeOptionButtonTwo).getByText(/bb8/i);

      const removeOptionButtonInvalid = screen.queryByRole('button', {
        name: /remove option: 999/i,
      });
      expect(removeOptionButtonInvalid).not.toBeInTheDocument();
    });

    describe('locked options', () => {
      const LOCKED_OPTIONS = [{ label: 'R2-D2', value: 1, locked: true }, ...OPTIONS.slice(1)];

      it('should be accessible', async () => {
        await assertAccessible(<Combobox options={LOCKED_OPTIONS} value={[1, 2]} multi />);
      });

      it('should render a locked selection without a remove button', () => {
        render(<Combobox options={LOCKED_OPTIONS} value={[1, 2]} multi />);

        const lockedChip = screen.getByText('(locked)').parentElement;
        within(lockedChip).getByText(/r2-d2/i);
        expect(lockedChip.closest('button')).toBeNull();
        expect(screen.queryByLabelText('Remove option: 1')).not.toBeInTheDocument();
        screen.getByLabelText('Remove option: 2');
      });

      it('should keep locked selections when removing all options', () => {
        const onChange = sinon.spy();
        render(<Combobox options={LOCKED_OPTIONS} value={[2, 1, 3]} onChange={onChange} multi />);

        fireEvent.click(screen.getByLabelText('Remove all selected options'));

        sinon.assert.calledOnceWithExactly(onChange, [1]);
      });

      it('should not offer to remove all options when every selection is locked', () => {
        render(<Combobox options={LOCKED_OPTIONS} value={[1]} multi />);

        expect(screen.queryByLabelText('Remove all selected options')).not.toBeInTheDocument();
      });

      it('should remove the last selection that is not locked on backspace', () => {
        const onChange = sinon.spy();
        render(<Combobox options={LOCKED_OPTIONS} value={[2, 3, 1]} onChange={onChange} multi />);

        fireEvent.keyDown(screen.getByTestId('react-gears-combobox-input'), { key: 'Backspace' });

        sinon.assert.calledOnceWithExactly(onChange, [2, 1]);
      });

      it('should not change the value on backspace when every selection is locked', () => {
        const onChange = sinon.spy();
        render(<Combobox options={LOCKED_OPTIONS} value={[1]} onChange={onChange} multi />);

        fireEvent.keyDown(screen.getByTestId('react-gears-combobox-input'), { key: 'Backspace' });

        sinon.assert.notCalled(onChange);
      });

      it('should still report an empty value on backspace when nothing is selected', () => {
        const onChange = sinon.spy();
        render(<Combobox options={LOCKED_OPTIONS} value={[]} onChange={onChange} multi />);

        fireEvent.keyDown(screen.getByTestId('react-gears-combobox-input'), { key: 'Backspace' });

        sinon.assert.calledOnceWithExactly(onChange, []);
      });

      it('should still let an unselected locked option be selected', () => {
        const onChange = sinon.spy();
        render(<Combobox options={LOCKED_OPTIONS} value={[2]} onChange={onChange} multi />);

        fireEvent.focus(screen.getByTestId('react-gears-combobox-input'));
        fireEvent.mouseDown(screen.getByText('R2-D2'));

        sinon.assert.calledOnceWithExactly(onChange, [2, 1]);
      });
    });
  });
});

describe('<Combobox /> RUM action names', () => {
  afterEach(cleanup);

  // Option labels are customer data, and the chips' aria-labels carry option values.
  const CUSTOMER_OPTIONS = [
    { label: 'Leslie Knope', value: 'tenant-1001' },
    { label: '123 Main St', value: 'property-2002' },
    { label: 'Ann Perkins', value: 'tenant-1003' },
  ];

  it('names options, selection chips, clear all and the menu toggle', () => {
    render(<Combobox multi options={CUSTOMER_OPTIONS} value={['tenant-1001', 'property-2002']} />);

    const options = screen.getAllByTestId('react-gears-combobox-dropdownitem-options');
    expect(options.length).toBeGreaterThan(0);
    options.forEach((option) => expect(actionNameFor(option)).toBe('Select option'));
    expect(actionNameFor(screen.getByLabelText('Remove option: "tenant-1001"'))).toBe(
      'Remove selection'
    );
    expect(actionNameFor(screen.getByLabelText('Remove option: "property-2002"'))).toBe(
      'Remove selection'
    );
    expect(actionNameFor(screen.getByLabelText('Remove all selected options'))).toBe(
      'Remove all selections'
    );
    expect(actionNameFor(screen.getByTestId('react-gears-combobox-button'))).toBe(
      'Toggle options menu'
    );
  });

  it('names the create item without the typed text', () => {
    render(<Combobox options={CUSTOMER_OPTIONS} onCreate={(label) => label} />);
    fireEvent.change(screen.getByTestId('react-gears-combobox-input'), {
      target: { value: 'Ron Swanson' },
    });

    expect(
      actionNameFor(screen.getByTestId('react-gears-combobox-dropdownitem-create-new-option'))
    ).toBe('Create option');
    expectNoNameContains(['Ron Swanson']);
  });

  it('never uses an option label or value as a name', () => {
    render(<Combobox multi options={CUSTOMER_OPTIONS} value={['tenant-1001']} />);

    expectNoNameContains(['Leslie Knope', '123 Main St', 'Ann Perkins', 'tenant-', 'property-']);
  });

  it('puts a caller-supplied name on the input', () => {
    render(
      <Combobox options={CUSTOMER_OPTIONS} data-dd-action-name="Tenant field opens options" />
    );

    expect(actionNameFor(screen.getByTestId('react-gears-combobox-input'))).toBe(
      'Tenant field opens options'
    );
  });
});
