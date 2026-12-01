import assert from 'assert';
import { cleanup, render } from '@testing-library/react';
import { shallow, mount } from 'enzyme';
import React from 'react';
import sinon from 'sinon';
import { actionNameFor, expectNoNameContains } from '../../tooling/actionNames';
import Icon from '../Icon/Icon';
import Modal from '../Modal/Modal';
import ImageCarousel from './ImageCarousel';
import UncontrolledCarousel from './UncontrolledCarousel';

describe('<ImageCarousel />', () => {
  let component;
  afterEach((done) => {
    if (component && component.prop('isOpen')) {
      component.setProps({ isOpen: false });
      const interval = setInterval(() => {
        if (!document.getElementsByClassName('modal').length) {
          clearInterval(interval);
          component = null;
          done();
        }
      }, 100);
    } else {
      done();
    }
  });

  it('should render a modal with desired props', () => {
    component = shallow(<ImageCarousel isOpen />);
    const modal = component.find(Modal);

    assert.strictEqual(modal.prop('backdrop'), true);
    assert.strictEqual(modal.prop('fade'), false);
    assert.strictEqual(modal.prop('isOpen'), true);
  });

  it('should render a close button', () => {
    component = shallow(<ImageCarousel />);
    const external = shallow(component.prop('external'));
    const icon = external.find(Icon);

    assert.strictEqual(icon.prop('name'), 'xmark');
  });

  it('should render a carousel', () => {
    const items = [{ src: 'empire' }, { src: 'phantom' }, { src: 'force' }];
    component = shallow(<ImageCarousel items={items} />);
    const external = shallow(component.prop('external'));
    const carousel = external.find(UncontrolledCarousel);

    assert.deepStrictEqual(carousel.prop('items'), [
      { src: 'empire' },
      { src: 'phantom' },
      { src: 'force' },
    ]);
    assert.strictEqual(carousel.prop('indicators'), true);
    assert.strictEqual(carousel.prop('controls'), true);
    assert.strictEqual(carousel.prop('autoPlay'), false);
    assert.strictEqual(carousel.prop('interval'), 0);
  });

  it('should call toggle when ESC is pressed', () => {
    const spy = sinon.spy();
    shallow(<ImageCarousel toggle={spy} />);

    const event = new KeyboardEvent('keyup', { key: 'Escape' });
    document.dispatchEvent(event);

    assert(spy.calledOnce);
  });

  it('should not call toggle when other keys are pressed', () => {
    const spy = sinon.spy();
    shallow(<ImageCarousel toggle={spy} />);

    const event = new KeyboardEvent('keyup', { key: 'Backspace' });
    document.dispatchEvent(event);

    assert(spy.notCalled);
  });

  describe('close button', () => {
    it('should call toggle on click', () => {
      const spy = sinon.spy();
      component = shallow(<ImageCarousel toggle={spy} />);
      const external = shallow(component.prop('external'));
      const icon = external.find(Icon);

      icon.simulate('click');

      assert(spy.calledOnce);
    });
  });

  it('should render with correct index', () => {
    const items = [{ src: 'empire' }, { src: 'phantom' }, { src: 'force' }];
    component = mount(<ImageCarousel items={items} index={2} isOpen />);
    const carousel = component.find(UncontrolledCarousel);
    assert.equal(carousel.state('activeIndex'), 2);
  });

  it('should render with correct with no index and then go to the appropriate index', () => {
    const items = [{ src: 'empire' }, { src: 'phantom' }, { src: 'force' }];
    component = mount(<ImageCarousel items={items} isOpen />);
    let carousel = component.find(UncontrolledCarousel);

    component.setProps({ index: 1 });
    component.update();
    carousel = component.find(UncontrolledCarousel);
    assert.equal(carousel.state('activeIndex'), 1);
  });

  it('should ignore out of bounds index', () => {
    const items = [{ src: 'empire' }, { src: 'phantom' }, { src: 'force' }];
    component = mount(<ImageCarousel items={items} isOpen />);
    let carousel = component.find(UncontrolledCarousel);

    component.setProps({ index: 52 });
    component.update();
    carousel = component.find(UncontrolledCarousel);
    assert.equal(carousel.state('activeIndex'), 0);
  });
});

describe('<ImageCarousel /> RUM action names', () => {
  afterEach(cleanup);

  // Captions and alt text come from customer uploads; the indicators use the caption as aria-label.
  const items = [
    { src: 'one.png', altText: '123 Main St', caption: 'Leslie Knope' },
    { src: 'two.png', altText: '123 Main St', caption: 'Leslie Knope' },
  ];

  it('names the close icon, the controls and the indicators', () => {
    render(<ImageCarousel isOpen items={items} />);

    expect(actionNameFor(document.body.querySelector('.fa-xmark'))).toBe('Close image viewer');
    expect(actionNameFor(document.body.querySelector('.carousel-control-prev'))).toBe(
      'Previous image'
    );
    expect(actionNameFor(document.body.querySelector('.carousel-control-next'))).toBe('Next image');
    const indicators = Array.from(document.body.querySelectorAll('.carousel-indicators > *'));
    expect(indicators).toHaveLength(2);
    indicators.forEach((indicator) => {
      // The name sits on the indicator list, so it must hold nothing but indicator buttons.
      expect(indicator.tagName).toBe('BUTTON');
      expect(actionNameFor(indicator)).toBe('Go to image');
    });
  });

  it('never uses captions or alt text as a name', () => {
    render(<ImageCarousel isOpen items={items} />);

    expectNoNameContains(['Leslie Knope', '123 Main St']);
  });

  it('does not name the modal or the carousel root, which hold the other controls', () => {
    render(<ImageCarousel isOpen items={items} />);

    expect(actionNameFor(document.body.querySelector('.modal'))).toBe(null);
    expect(actionNameFor(document.body.querySelector('.carousel'))).toBe(null);
    expect(actionNameFor(document.body.querySelector('.carousel-item img'))).toBe(null);
  });
});
