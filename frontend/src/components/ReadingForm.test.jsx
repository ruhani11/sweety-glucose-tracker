import { describe, test, expect, vi } from "vitest";

import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import ReadingForm from "./ReadingForm";

function renderForm(initialReading = undefined) {
  const onSave = vi.fn().mockResolvedValue({});
  const onCancel = vi.fn();

  render(
    <ReadingForm
      initialReading={initialReading}
      onSave={onSave}
      onCancel={onCancel}
    />
  );

  return {
    onSave,
    onCancel,
    user: userEvent.setup(),
  };
}

describe("ReadingForm", () => {
  test("Renders all required form fields", () => {
    renderForm();

    expect(
      screen.getByLabelText("Date")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Time slot")
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText("Glucose value (mg/dL)")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Save reading" })
    ).toBeInTheDocument();
  });

  test("Rejects missing glucose value", async () => {
    const { user, onSave } = renderForm();

    await user.click(
      screen.getByRole("button", { name: "Save reading" })
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please enter a glucose value."
    );

    expect(onSave).not.toHaveBeenCalled();
  });

  test.each([
    ["below minimum", "39"],
    ["above maximum", "601"],
    ["decimal", "110.5"],
  ])(
    "Rejects %s glucose value",
    async (label, value) => {
      const { user, onSave } = renderForm();

      fireEvent.change(
        screen.getByLabelText("Glucose value (mg/dL)"),
        {
          target: { value },
        }
      );

      await user.click(
        screen.getByRole("button", { name: "Save reading" })
      );

      expect(screen.getByRole("alert")).toHaveTextContent(
        "Value must be a whole number between 40 and 600 mg/dL."
      );

      expect(onSave).not.toHaveBeenCalled();
    }
  );

  test("Rejects future date", async () => {
    const { user, onSave } = renderForm();

    fireEvent.change(
      screen.getByLabelText("Date"),
      {
        target: { value: "2099-12-31" },
      }
    );

    await user.type(
      screen.getByLabelText("Glucose value (mg/dL)"),
      "110"
    );

    await user.click(
      screen.getByRole("button", { name: "Save reading" })
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Date cannot be in the future."
    );

    expect(onSave).not.toHaveBeenCalled();
  });

  test("Rejects missing date", async () => {
    const { user, onSave } = renderForm();

    fireEvent.change(
      screen.getByLabelText("Date"),
      {
        target: { value: "" },
      }
    );

    await user.click(
      screen.getByRole("button", { name: "Save reading" })
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please select a date."
    );

    expect(onSave).not.toHaveBeenCalled();
  });

  test("Submits valid reading with numeric glucose value", async () => {
    const { user, onSave } = renderForm();

    fireEvent.change(
      screen.getByLabelText("Date"),
      {
        target: { value: "2024-03-15" },
      }
    );

    await user.selectOptions(
      screen.getByLabelText("Time slot"),
      "after_lunch"
    );

    await user.type(
      screen.getByLabelText("Glucose value (mg/dL)"),
      "145"
    );

    await user.click(
      screen.getByRole("button", { name: "Save reading" })
    );

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        reading_date: "2024-03-15",
        time_slot: "after_lunch",
        glucose_value: 145,
      });
    });
  });

  test("Displays backend duplicate-slot validation error", async () => {
    const { user, onSave } = renderForm();

    onSave.mockRejectedValueOnce({
      response: {
        data: {
          message: "A reading already exists for this time slot.",
        },
      },
    });

    await user.type(
      screen.getByLabelText("Glucose value (mg/dL)"),
      "120"
    );

    await user.click(
      screen.getByRole("button", { name: "Save reading" })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "A reading already exists for this time slot."
    );
  });

  test("Populates existing reading and supports editing", async () => {
    const { user, onSave } = renderForm({
      id: "example-reading-id",
      reading_date: "2024-03-15",
      time_slot: "morning_fasting",
      glucose_value: 110,
    });

    const glucoseInput = screen.getByLabelText(
      "Glucose value (mg/dL)"
    );

    expect(glucoseInput).toHaveValue(110);

    await user.clear(glucoseInput);
    await user.type(glucoseInput, "125");

    await user.click(
      screen.getByRole("button", { name: "Update reading" })
    );

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        reading_date: "2024-03-15",
        time_slot: "morning_fasting",
        glucose_value: 125,
      });
    });
  });

  test("Cancel does not submit the reading", async () => {
    const { user, onCancel, onSave } = renderForm();

    await user.click(
      screen.getByRole("button", { name: "Cancel" })
    );

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });
});