import { test, expect } from '@playwright/test';

test.describe('Agent Configuration', () => {
  test('should create a new agent and display it in the list', async ({ page }) => {
    // 1. Navigate to the local server URL
    await page.goto('http://localhost:3000');

    // 2. Go to the Agent Config page/tab
    // Assuming the sidebar has a link to /agents with text "Agents" or "Agent Config"
    // If not, navigating directly ensures we reach the page correctly.
    await page.goto('http://localhost:3000/agents');

    // 3. Verify that the "Agents" list and the "+" (Create New) button are visible.
    const agentsHeading = page.getByRole('heading', { name: 'Agents' });
    await expect(agentsHeading).toBeVisible();

    // The + button is next to the "Agents" heading
    // It's a button containing the Plus icon (lucide-plus)
    const createButton = page.locator('button').filter({ has: page.locator('svg.lucide-plus') });
    await expect(createButton).toBeVisible();

    // 4. Click the "+" button to create a new agent.
    await createButton.click();

    // 5. Fill in the "Agent Name" input field
    // Using a more robust locator based on the adjacent label
    const nameInput = page.locator('label:has-text("Agent Name") + input');
    await expect(nameInput).toBeVisible();
    await nameInput.fill('Playwright Test Bot');

    // 6. Fill in the "Voice Persona" input with "Alloy" (since it's a select field with limited options)
    const voiceSelect = page.locator('label:has-text("Voice Persona") + select');
    // Assuming "Alloy" is the default or one of the options
    await voiceSelect.selectOption({ label: 'Alloy' });

    // 7. Fill in the "System Prompt" textarea
    const promptTextarea = page.locator('textarea');
    await promptTextarea.fill('This is an automated test prompt.');

    // 8. Click the "Save Changes" button.
    const saveButton = page.getByRole('button', { name: 'Save Changes' });
    await saveButton.click();

    // 9. Verify that the newly created "Playwright Test Bot" appears in the left sidebar list of agents.
    const newAgentInList = page.getByRole('button').filter({ hasText: 'Playwright Test Bot' }).first();
    
    // Wait for the fetchAgents re-render to complete and the item to be visible
    await expect(newAgentInList).toBeVisible();
  });
});
