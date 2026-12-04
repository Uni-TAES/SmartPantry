import { afterEach, describe, expect, it } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import CreateCollectionDialog from '../CreateCollectionDialog.vue';

let wrapper: VueWrapper | undefined;

function mountDialog(props: { open?: boolean; errorMessage?: string } = {}) {
  wrapper = mount(CreateCollectionDialog, {
    attachTo: document.body,
    props: {
      open: true,
      ...props,
    },
  });

  return wrapper;
}

function getNameInput() {
  return document.body.querySelector<HTMLInputElement>('[data-testid="collection-name-input"]')!;
}

function getSubmitButton() {
  return document.body.querySelector<HTMLButtonElement>('[data-testid="create-collection-dialog"] button[type="submit"]')!;
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = '';
});

describe('CreateCollectionDialog', () => {
  it('renders the creation form when open', async () => {
    mountDialog();
    await flushPromises();

    expect(document.body.textContent).toContain('Create a collection');
    expect(getNameInput()).not.toBeNull();
  });

  it('does not render the form when closed', async () => {
    mountDialog({ open: false });
    await flushPromises();

    expect(document.body.querySelector('[data-testid="create-collection-dialog"]')).toBeNull();
  });

  it('emits the trimmed collection name', async () => {
    const component = mountDialog();
    await flushPromises();

    getNameInput().value = '  Weeknight meals  ';
    getNameInput().dispatchEvent(new Event('input'));
    await flushPromises();
    getSubmitButton().click();
    await flushPromises();

    expect(component.emitted('create')).toEqual([['Weeknight meals']]);
  });

  it('rejects a name containing only spaces', async () => {
    const component = mountDialog();
    await flushPromises();

    getNameInput().value = '     ';
    getNameInput().dispatchEvent(new Event('input'));
    await flushPromises();
    getSubmitButton().click();
    await flushPromises();

    expect(document.body.textContent).toContain('Enter a collection name.');
    expect(component.emitted('create')).toBeUndefined();
  });

  it('rejects an empty name', async () => {
    const component = mountDialog();
    await flushPromises();

    getSubmitButton().click();
    await flushPromises();

    expect(document.body.textContent).toContain('Enter a collection name.');
    expect(component.emitted('create')).toBeUndefined();
  });

  it('does not emit create when the form is invalid', async () => {
    const component = mountDialog();
    await flushPromises();

    getNameInput().value = '\t  \n';
    getNameInput().dispatchEvent(new Event('input'));
    await flushPromises();
    getSubmitButton().click();
    await flushPromises();

    expect(component.emitted('create')).toBeUndefined();
  });

  it('displays an error returned by the parent', async () => {
    mountDialog({ errorMessage: 'A collection with this name already exists.' });
    await flushPromises();

    expect(document.body.textContent).toContain('A collection with this name already exists.');
    expect(document.body.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('emits update:open false when cancelled', async () => {
    const component = mountDialog();
    await flushPromises();

    const cancelButton = [...document.body.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('Cancel')) as HTMLButtonElement;
    cancelButton.click();
    await flushPromises();

    expect(component.emitted('update:open')).toContainEqual([false]);
    expect(component.emitted('create')).toBeUndefined();
  });

  it('clears local validation errors when reopened', async () => {
    const component = mountDialog();
    await flushPromises();

    getSubmitButton().click();
    await flushPromises();
    expect(document.body.textContent).toContain('Enter a collection name.');

    await component.setProps({ open: false });
    await component.setProps({ open: true });
    await flushPromises();

    expect(document.body.textContent).not.toContain('Enter a collection name.');
    expect(getNameInput().value).toBe('');
  });

  it('does not emit create when cancelled after entering a name', async () => {
    const component = mountDialog();
    await flushPromises();

    getNameInput().value = 'Meal prep';
    getNameInput().dispatchEvent(new Event('input'));
    await flushPromises();

    const cancelButton = [...document.body.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('Cancel')) as HTMLButtonElement;
    cancelButton.click();
    await flushPromises();

    expect(component.emitted('create')).toBeUndefined();
  });
});
