import React from "react";
import {
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Gift,
  FileText,
  Pencil,
} from "lucide-react";
import "./ViewCustomer.css";

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getInitials = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

function Detail({ label, value, icon: Icon, full }) {
  return (
    <div className={`vc-field ${full ? "vc-full" : ""}`}>
      <span className="vc-label">{label}</span>

      <div className={`vc-value ${value ? "" : "vc-empty"}`}>
        {Icon && <Icon size={16} />}
        <span>{value || "Not provided"}</span>
      </div>
    </div>
  );
}

function ViewCustomer({ customer, onClose, onEdit }) {
  if (!customer) return null;

  const fullName = customer.fullName || customer.name || "";
  const phone = customer.phone || customer.phoneNumber || "";
  const dob = customer.dateOfBirth || customer.dob || "";
  const pincode = customer.pincode || customer.pinCode || "";
  const occasions = customer.specialOccasions || [];

  return (
    <div className="vc-overlay" onClick={onClose}>
      <div className="vc-modal" onClick={(e) => e.stopPropagation()}>
        <div className="vc-header">
          <div className="vc-header-left">
            <div className="vc-avatar">{getInitials(fullName) || "?"}</div>

            <div>
              <h2>{fullName || "Customer"}</h2>
              <p>Customer details</p>
            </div>
          </div>

          <button
            type="button"
            className="vc-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={22} />
          </button>
        </div>

        <div className="vc-body">
          <div className="vc-section-title">
            <User size={18} />
            <h3>Personal Information</h3>
          </div>

          <div className="vc-grid">
            <Detail label="Full Name" value={fullName} icon={User} full />
            <Detail label="Phone Number" value={phone && `+91 ${phone}`} icon={Phone} />
            <Detail label="Email Address" value={customer.email} icon={Mail} />
            <Detail label="Gender" value={customer.gender} />
            <Detail label="Date of Birth" value={formatDate(dob)} icon={Calendar} />
            <Detail label="Age Group" value={customer.ageGroup} />
            <Detail label="Customer Since" value={customer.since} />
          </div>

          <div className="vc-divider" />

          <div className="vc-section-title">
            <MapPin size={18} />
            <h3>Address Information</h3>
          </div>

          <div className="vc-grid">
            <Detail label="City" value={customer.city} />
            <Detail label="State" value={customer.state} />
            <Detail label="Pincode" value={pincode} full />
          </div>

          <div className="vc-divider" />

          <div className="vc-section-title">
            <Gift size={18} />
            <h3>Special Occasions</h3>
          </div>

          {occasions.length === 0 ? (
            <p className="vc-none">No special occasions added.</p>
          ) : (
            occasions.map((occasion, index) => (
              <div className="vc-occasion" key={index}>
                <div className="vc-occasion-icon">
                  <Calendar size={18} />
                </div>

                <div>
                  <strong>{occasion.name}</strong>
                  <span>{formatDate(occasion.date)}</span>
                </div>
              </div>
            ))
          )}

          <div className="vc-divider" />

          <div className="vc-section-title">
            <FileText size={18} />
            <h3>Additional Notes</h3>
          </div>

          <div className={`vc-notes ${customer.notes ? "" : "vc-empty"}`}>
            {customer.notes || "No notes added."}
          </div>
        </div>

        <div className="vc-footer">
          <button type="button" className="vc-cancel" onClick={onClose}>
            Close
          </button>

          {onEdit && (
            <button
              type="button"
              className="vc-edit"
              onClick={() => onEdit(customer)}
            >
              <Pencil size={16} />
              Edit Customer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ViewCustomer;