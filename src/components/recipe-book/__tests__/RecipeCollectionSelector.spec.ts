import { afterEach, describe, expect, it } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import RecipeCollectionSelector from '../RecipeCollectionSelector.vue';
import type { RecipeCollection } from '@/types/recipeBook';

const collections: RecipeCollection[] = [
  { id: 'weeknight', name: 'Weeknight meals', recipeIds: [] },
  { id: 'desserts', name: 'Desserts', recipeIds: ['42'] },
];

let wrapper: VueWrapper | undefined;

function mountDialog(overrides: Partial<{
  open: boolean;
  collections: RecipeCollection[];
  recipeTitle: string;
  showSaveWithoutCollection: boolean;
}> = {}) {
  wrapper = mount(RecipeCollectionSelector, {
    attachTo: document.body,
    props: {
      open: true,
      collections: [],
      recipeTitle: 'Tomato rice',
      ...overrides,
    },
  });

  return wrapper;
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  document.body.innerHTML = '';
});

describe('RecipeCollectionSelector', () => {
  it('renders the save dialog when open', async () => {
    mountDialog();
    await flushPromises();

    expect(document.body.textContent).toContain('Save recipe');
    expect(document.body.textContent).toContain('Tomato rice');
  });

  it('does not render dialog content when closed', async () => {
    mountDialog({ open: false });
    await flushPromises();

    expect(document.body.querySelector('[data-testid="collection-selector-dialog"]')).toBeNull();
  });

  it('shows an empty state when no collections exist', async () => {
    mountDialog();
    await flushPromises();

    expect(document.body.textContent).toContain('You have not created any collections yet.');
    expect(document.body.querySelectorAll('[data-testid^="select-collection-"]')).toHaveLength(0);
  });

  it('renders every available collection', async () => {
    mountDialog({ collections });
    await flushPromises();

    expect(document.body.querySelector('[data-testid="select-collection-weeknight"]')?.textContent).toContain(
      'Weeknight meals',
    );
    expect(document.body.querySelector('[data-testid="select-collection-desserts"]')?.textContent).toContain(
      'Desserts',
    );
  });

  it('emits the selected collection ID', async () => {
    const component = mountDialog({ collections });
    await flushPromises();

    (document.body.querySelector('[data-testid="select-collection-desserts"]') as HTMLButtonElement).click();
    await flushPromises();

    expect(component.emitted('select')).toEqual([['desserts']]);
  });

  it('can hide the save-without-collection option when used as an organizer', async () => {
    mountDialog({ showSaveWithoutCollection: false, collections });
    await flushPromises();

    expect(document.body.querySelector('[data-testid="save-without-collection"]')).toBeNull();
    expect(document.body.querySelector('[data-testid="select-collection-weeknight"]')).not.toBeNull();
  });

  it('emits saveWithoutCollection when that option is selected', async () => {
    const component = mountDialog({ collections });
    await flushPromises();

    (document.body.querySelector('[data-testid="save-without-collection"]') as HTMLButtonElement).click();
    await flushPromises();

    expect(component.emitted('saveWithoutCollection')).toHaveLength(1);
    expect(component.emitted('select')).toBeUndefined();
  });

  it('emits create when the user chooses to create a collection', async () => {
    const component = mountDialog();
    await flushPromises();

    (document.body.querySelector('[data-testid="create-collection-from-save"]') as HTMLButtonElement).click();
    await flushPromises();

    expect(component.emitted('create')).toHaveLength(1);
  });

  it('emits update:open when the dialog is closed', async () => {
    const component = mountDialog();
    await flushPromises();

    (document.body.querySelector('[data-slot="dialog-close"]') as HTMLButtonElement).click();
    await flushPromises();

    expect(component.emitted('update:open')).toContainEqual([false]);
  });

  it('updates the displayed collections when the prop changes', async () => {
    const component = mountDialog();
    await flushPromises();

    await component.setProps({ collections });
    await flushPromises();

    expect(document.body.textContent).toContain('Weeknight meals');
    expect(document.body.textContent).toContain('Desserts');
    expect(document.body.textContent).not.toContain('You have not created any collections yet.');
  });

  it('updates the recipe title when the selected recipe changes', async () => {
    const component = mountDialog();
    await flushPromises();

    await component.setProps({ recipeTitle: 'Vegetable soup' });
    await flushPromises();

    expect(document.body.textContent).toContain('Vegetable soup');
    expect(document.body.textContent).not.toContain('Tomato rice');
  });
});
