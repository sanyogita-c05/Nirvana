import { useState, useEffect } from "react";
import {
  X,
  UserRound,
  MapPin,
  CalendarHeart,
  FileText,
  Plus,
  Trash2,
  CalendarDays,
  Phone,
  Mail,
  Save,
} from "lucide-react";

import "./AddCustomer.css";

const initialForm = {
  fullName: "",
  phone: "",
  email: "",
  gender: "",
  dateOfBirth: "",
  city: "",
  state: "",
  pincode: "",
  notes: "",
};

function AddCustomer({ onClose, onSave }) {
  const [form, setForm] = useState(initialForm);
  const [occasions, setOccasions] = useState([]);
  const [errors, setErrors] = useState({});

  // Lock background page scroll while the modal is open,
  // and allow closing with the Escape key.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const addOccasion = (type = "Other") => {
    setOccasions((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        type,
        name: type === "Other" ? "" : type,
        date: "",
      },
    ]);
  };

  const updateOccasion = (id, field, value) => {
    setOccasions((prev) =>
      prev.map((occasion) =>
        occasion.id === id
          ? { ...occasion, [field]: value }
          : occasion
      )
    );
  };

  const removeOccasion = (id) => {
    setOccasions((prev) =>
      prev.filter((occasion) => occasion.id !== id)
    );
  };

  const validateForm = () => {
    const newErrors = {};

    if (!form.fullName.trim()) {
      newErrors.fullName = "Customer name is required.";
    }

    if (!form.phone.trim()) {
      newErrors.phone = "Phone number is required.";
    } else if (!/^[0-9]{10}$/.test(form.phone.trim())) {
      newErrors.phone = "Enter a valid 10-digit phone number.";
    }

    if (
      form.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
    ) {
      newErrors.email = "Enter a valid email address.";
    }

    if (form.pincode && !/^[0-9]{6}$/.test(form.pincode)) {
      newErrors.pincode = "Enter a valid 6-digit pincode.";
    }

    occasions.forEach((occasion, index) => {
      if (!occasion.date) {
        newErrors[`occasion-${occasion.id}`] =
          `Please select a date for occasion ${index + 1}.`;
      }

      if (occasion.type === "Other" && !occasion.name.trim()) {
        newErrors[`occasion-name-${occasion.id}`] =
          "Please enter the occasion name.";
      }
    });

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    const customerData = {
      ...form,
      specialOccasions: occasions.map(({ id, ...occasion }) => occasion),
    };

    try {
      await onSave?.(customerData);
      onClose?.();
    } catch (err) {
      window.alert(
        err.response?.data?.message || "Failed to save customer."
      );
    }
  };

  return (
    <div className="ac-overlay" onClick={onClose}>
      <div
        className="ac-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}

        <div className="ac-header">
          <div className="ac-header-icon">
            <UserRound size={25} />
          </div>

          <div className="ac-header-text">
            <h2>Add New Customer</h2>
            <p>
              Add customer information and remember their
              special moments.
            </p>
          </div>

          <button
            type="button"
            className="ac-close"
            onClick={onClose}
            aria-label="Close form"
          >
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {/* Scrollable body */}

          <div className="ac-body">
            {/* Basic Details */}

            <section className="ac-section">
              <div className="ac-section-heading">
                <div className="ac-section-icon peach">
                  <UserRound size={19} />
                </div>

                <div>
                  <h3>Basic Details</h3>
                  <p>Let's get to know your customer.</p>
                </div>
              </div>

              <div className="ac-form-grid">
                <div className="ac-field full-width">
                  <label>
                    Full Name <span>*</span>
                  </label>

                  <input
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Enter customer's full name"
                  />

                  {errors.fullName && (
                    <small className="ac-error">{errors.fullName}</small>
                  )}
                </div>

                <div className="ac-field">
                  <label>
                    Phone Number <span>*</span>
                  </label>

                  <div className="ac-input-icon">
                    <Phone size={17} />

                    <input
                      name="phone"
                      type="tel"
                      maxLength={10}
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="10-digit mobile number"
                    />
                  </div>

                  {errors.phone && (
                    <small className="ac-error">{errors.phone}</small>
                  )}
                </div>

                <div className="ac-field">
                  <label>Email Address</label>

                  <div className="ac-input-icon">
                    <Mail size={17} />

                    <input
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="example@email.com"
                    />
                  </div>

                  {errors.email && (
                    <small className="ac-error">{errors.email}</small>
                  )}
                </div>

                <div className="ac-field">
                  <label>Gender</label>

                  <select
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                  >
                    <option value="">Select gender</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">
                      Prefer not to say
                    </option>
                  </select>
                </div>

                <div className="ac-field">
                  <label>Date of Birth</label>

                  <input
                    type="date"
                    name="dateOfBirth"
                    value={form.dateOfBirth}
                    max={new Date().toISOString().split("T")[0]}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </section>

            {/* Address */}

            <section className="ac-section">
              <div className="ac-section-heading">
                <div className="ac-section-icon lilac">
                  <MapPin size={19} />
                </div>

                <div>
                  <h3>Address Details</h3>
                  <p>Where is your customer located?</p>
                </div>
              </div>

              <div className="ac-form-grid">
                <div className="ac-field">
                  <label>City</label>

                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                  />
                </div>

                <div className="ac-field">
                  <label>State</label>

                  <input
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                  />
                </div>

                <div className="ac-field">
                  <label>Pincode</label>

                  <input
                    name="pincode"
                    type="text"
                    maxLength={6}
                    value={form.pincode}
                    onChange={handleChange}
                    placeholder="6-digit pincode"
                  />

                  {errors.pincode && (
                    <small className="ac-error">{errors.pincode}</small>
                  )}
                </div>
              </div>
            </section>

            {/* Special Occasions */}

            <section className="ac-section ac-occasion-section">
              <div className="ac-section-heading">
                <div className="ac-section-icon pink">
                  <CalendarHeart size={19} />
                </div>

                <div>
                  <h3>Special Occasions</h3>
                  <p>
                    Never miss a chance to make your customers feel
                    special!
                  </p>
                </div>
              </div>

              <div className="ac-occasion-note">
                <CalendarDays size={18} />

                <p>
                  Add birthdays, anniversaries and other important
                  dates to remember your customers.
                </p>
              </div>

              <div className="ac-occasion-list">
                {occasions.map((occasion, index) => (
                  <div className="ac-occasion-card" key={occasion.id}>
                    <div className="ac-occasion-top">
                      <strong>Occasion {index + 1}</strong>

                      <button
                        type="button"
                        className="ac-remove-btn"
                        onClick={() => removeOccasion(occasion.id)}
                        aria-label="Remove occasion"
                      >
                        <Trash2 size={16} />
                        Remove
                      </button>
                    </div>

                    <div className="ac-form-grid">
                      <div className="ac-field">
                        <label>Occasion Type</label>

                        <select
                          value={occasion.type}
                          onChange={(e) => {
                            const type = e.target.value;

                            setOccasions((prev) =>
                              prev.map((item) =>
                                item.id === occasion.id
                                  ? {
                                      ...item,
                                      type,
                                      name: type === "Other" ? "" : type,
                                    }
                                  : item
                              )
                            );
                          }}
                        >
                          <option value="Birthday">Birthday</option>
                          <option value="Anniversary">Anniversary</option>
                          <option value="Other">Other Special Day</option>
                        </select>
                      </div>

                      {occasion.type === "Other" && (
                        <div className="ac-field">
                          <label>Occasion Name</label>

                          <input
                            value={occasion.name}
                            onChange={(e) =>
                              updateOccasion(
                                occasion.id,
                                "name",
                                e.target.value
                              )
                            }
                            placeholder="e.g. Child's birthday"
                          />

                          {errors[`occasion-name-${occasion.id}`] && (
                            <small className="ac-error">
                              {errors[`occasion-name-${occasion.id}`]}
                            </small>
                          )}
                        </div>
                      )}

                      <div className="ac-field">
                        <label>Occasion Date</label>

                        <input
                          type="date"
                          value={occasion.date}
                          onChange={(e) =>
                            updateOccasion(
                              occasion.id,
                              "date",
                              e.target.value
                            )
                          }
                        />

                        {errors[`occasion-${occasion.id}`] && (
                          <small className="ac-error">
                            {errors[`occasion-${occasion.id}`]}
                          </small>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="ac-add-occasion"
                onClick={() => addOccasion("Other")}
              >
                <Plus size={17} />
                Add Another Occasion
              </button>

              <div className="ac-quick-occasions">
                <span>Quick add:</span>

                <button
                  type="button"
                  onClick={() => addOccasion("Birthday")}
                >
                  <Plus size={14} /> Birthday
                </button>

                <button
                  type="button"
                  onClick={() => addOccasion("Anniversary")}
                >
                  <Plus size={14} /> Anniversary
                </button>
              </div>
            </section>

            {/* Additional Notes */}

            <section className="ac-section">
              <div className="ac-section-heading">
                <div className="ac-section-icon mint">
                  <FileText size={19} />
                </div>

                <div>
                  <h3>Additional Notes</h3>
                  <p>Anything else worth remembering?</p>
                </div>
              </div>

              <div className="ac-field">
                <label>Customer Notes</label>

                <textarea
                  name="notes"
                  rows={3}
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add preferences, requirements or other useful information..."
                />
              </div>
            </section>
          </div>

          {/* Footer (always visible) */}

          <div className="ac-footer">
            <p>
              <span>*</span> Required fields
            </p>

            <div className="ac-footer-actions">
              <button
                type="button"
                className="ac-cancel-btn"
                onClick={onClose}
              >
                Cancel
              </button>

              <button type="submit" className="ac-save-btn">
                <Save size={17} />
                Save Customer
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddCustomer;