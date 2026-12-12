import React, { useEffect, useState } from "react";
import {
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Plus,
  Trash2,
  Save,
} from "lucide-react";
import "./EditCustomer.css";

function EditCustomer({ customer, onClose, onSave }) {
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    gender: "",
    dateOfBirth: "",
    city: "",
    state: "",
    pincode: "",
    notes: "",
    specialOccasions: [],
  });

  useEffect(() => {
    if (customer) {
      setFormData({
        fullName: customer.fullName || customer.name || "",
        phone: customer.phone || customer.phoneNumber || "",
        email: customer.email || "",
        gender: customer.gender || "",
        dateOfBirth: customer.dateOfBirth || customer.dob || "",
        city: customer.city || "",
        state: customer.state || "",
        pincode: customer.pincode || customer.pinCode || "",
        notes: customer.notes || "",
        specialOccasions: customer.specialOccasions || [],
      });
    }
  }, [customer]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleOccasionChange = (index, field, value) => {
    const updatedOccasions = [...formData.specialOccasions];

    updatedOccasions[index] = {
      ...updatedOccasions[index],
      [field]: value,
    };

    setFormData((prev) => ({
      ...prev,
      specialOccasions: updatedOccasions,
    }));
  };

  const addOccasion = () => {
    setFormData((prev) => ({
      ...prev,
      specialOccasions: [
        ...prev.specialOccasions,
        { name: "", date: "" },
      ],
    }));
  };

  const removeOccasion = (index) => {
    setFormData((prev) => ({
      ...prev,
      specialOccasions: prev.specialOccasions.filter(
        (_, i) => i !== index
      ),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.fullName.trim()) {
      alert("Please enter customer name.");
      return;
    }

    if (!/^\d{10}$/.test(formData.phone)) {
      alert("Please enter a valid 10-digit phone number.");
      return;
    }

    if (
      formData.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
    ) {
      alert("Please enter a valid email address.");
      return;
    }

    if (
      formData.pincode &&
      !/^\d{6}$/.test(formData.pincode)
    ) {
      alert("Please enter a valid 6-digit pincode.");
      return;
    }

    const invalidOccasion = formData.specialOccasions.some(
      (occasion) =>
        !occasion.name?.trim() || !occasion.date
    );

    if (invalidOccasion) {
      alert("Please complete all special occasion details.");
      return;
    }

    onSave({
      ...customer,
      ...formData,
    });
  };

  return (
    <div className="ec-overlay" onClick={onClose}>
      <div
        className="ec-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ec-header">
          <div>
            <h2>Edit Customer</h2>
            <p>Update your customer's information</p>
          </div>

          <button
            type="button"
            className="ec-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="ec-body">
            <div className="ec-section-title">
              <User size={18} />
              <h3>Personal Information</h3>
            </div>

            <div className="ec-grid">
              <div className="ec-field ec-full">
                <label>Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter customer name"
                  required
                />
              </div>

              <div className="ec-field">
                <label>Phone Number *</label>
                <div className="ec-input-icon">
                  <Phone size={17} />
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="10-digit mobile number"
                    maxLength="10"
                    required
                  />
                </div>
              </div>

              <div className="ec-field">
                <label>Email Address</label>
                <div className="ec-input-icon">
                  <Mail size={17} />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="customer@email.com"
                  />
                </div>
              </div>

              <div className="ec-field">
                <label>Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="ec-field">
                <label>Date of Birth</label>
                <div className="ec-input-icon">
                  <Calendar size={17} />
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={formData.dateOfBirth}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <div className="ec-divider" />

            <div className="ec-section-title">
              <MapPin size={18} />
              <h3>Address Information</h3>
            </div>

            <div className="ec-grid">
              <div className="ec-field">
                <label>City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Enter city"
                />
              </div>

              <div className="ec-field">
                <label>State</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder="Enter state"
                />
              </div>

              <div className="ec-field ec-full">
                <label>Pincode</label>
                <input
                  type="text"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="6-digit pincode"
                  maxLength="6"
                />
              </div>
            </div>

            <div className="ec-divider" />

            <div className="ec-section-title">
              <Calendar size={18} />
              <h3>Special Occasions</h3>
            </div>

            <p className="ec-hint">
              Add birthdays, anniversaries, or other important dates.
            </p>

            {formData.specialOccasions.map((occasion, index) => (
              <div className="ec-occasion" key={index}>
                <div className="ec-field">
                  <label>Occasion Name</label>
                  <input
                    type="text"
                    value={occasion.name || ""}
                    onChange={(e) =>
                      handleOccasionChange(
                        index,
                        "name",
                        e.target.value
                      )
                    }
                    placeholder="e.g. Birthday"
                  />
                </div>

                <div className="ec-field">
                  <label>Date</label>
                  <input
                    type="date"
                    value={occasion.date || ""}
                    onChange={(e) =>
                      handleOccasionChange(
                        index,
                        "date",
                        e.target.value
                      )
                    }
                  />
                </div>

                <button
                  type="button"
                  className="ec-remove"
                  onClick={() => removeOccasion(index)}
                  aria-label="Remove occasion"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}

            <button
              type="button"
              className="ec-add-occasion"
              onClick={addOccasion}
            >
              <Plus size={17} />
              Add Occasion
            </button>

            <div className="ec-divider" />

            <div className="ec-field">
              <label>Additional Notes</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Add any additional information about this customer..."
                rows="3"
              />
            </div>
          </div>

          <div className="ec-footer">
            <button
              type="button"
              className="ec-cancel"
              onClick={onClose}
            >
              Cancel
            </button>

            <button type="submit" className="ec-save">
              <Save size={17} />
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditCustomer;