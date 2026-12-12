import { useMemo, useState } from "react";
import {
  Users,
  Sparkles,
  MapPin,
  LayoutGrid,
  Search,
  Phone,
  Mail,
  Eye,
  Pencil,
  Trash2,
  Plus,
  FileSpreadsheet,
} from "lucide-react";

import { customers as customerData } from "../../data/customers";
import AddCustomer from "./AddCustomer";
import EditCustomer from "./EditCustomer";
import ViewCustomer from "./ViewCustomer";
import "./customerdetails.css";

const accents = [
  "#f0816f",
  "#9b87d6",
  "#4fa585",
  "#d9953a",
  "#d46a82",
  "#5b9a9a",
];

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function CustomerDetailsContent() {
  const [customers, setCustomers] = useState(customerData);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("all");
  const [ageGroup, setAgeGroup] = useState("all");
  const [gender, setGender] = useState("all");

  const [showAddCustomer, setShowAddCustomer] = useState(false);

  // Edit customer states
  const [showEditCustomer, setShowEditCustomer] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  // View customer state
  const [viewingCustomer, setViewingCustomer] = useState(null);

  // Dynamic filter options
  const locations = [
    ...new Set(customers.map((c) => c.location).filter(Boolean)),
  ].sort();

  const ageGroups = [
    ...new Set(customers.map((c) => c.ageGroup).filter(Boolean)),
  ].sort();

  const genders = [
    ...new Set(customers.map((c) => c.gender).filter(Boolean)),
  ].sort();

  const segments = new Set(
    customers.map((c) => c.segment).filter(Boolean)
  );

  const newCount = customers.filter((c) => c.isNew).length;

  // Search and filter customers
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return customers.filter((c) => {
      const matchesSearch =
        !q ||
        (c.name || "").toLowerCase().includes(q) ||
        (c.phone || "").includes(q) ||
        (c.email || "").toLowerCase().includes(q);

      const matchesLocation =
        location === "all" || c.location === location;

      const matchesAge =
        ageGroup === "all" || c.ageGroup === ageGroup;

      const matchesGender =
        gender === "all" || c.gender === gender;

      return (
        matchesSearch &&
        matchesLocation &&
        matchesAge &&
        matchesGender
      );
    });
  }, [customers, search, location, ageGroup, gender]);

  // Delete customer
  const handleDelete = (id) => {
    if (
      window.confirm(
        "Are you sure you want to delete this customer?"
      )
    ) {
      setCustomers((prev) =>
        prev.filter((customer) => customer.id !== id)
      );
    }
  };

  // Add customer from AddCustomer form
  const handleAddCustomer = (data) => {
    const newCustomer = {
      id: Date.now(),
      name: data.fullName,
      phone: data.phone,
      email: data.email || "",
      gender: data.gender || "Not specified",

      location:
        [data.city, data.state]
          .filter(Boolean)
          .join(", ") || "Not specified",

      ageGroup: "Not specified",
      since: new Date().getFullYear().toString(),
      segment: "New",
      isNew: true,

      dateOfBirth: data.dateOfBirth || "",
      pincode: data.pincode || "",
      notes: data.notes || "",
      specialOccasions: data.specialOccasions || [],
    };

    setCustomers((prev) => [newCustomer, ...prev]);
    setShowAddCustomer(false);
  };

  // Open View Customer modal
  const handleViewClick = (customer) => {
    const parts = (customer.location || "").split(",");

    setViewingCustomer({
      ...customer,
      fullName: customer.name || "",
      gender:
        customer.gender === "Not specified" ? "" : customer.gender || "",
      city: parts[0] ? parts[0].trim() : "",
      state: parts.slice(1).join(",").trim(),
      ageGroup:
        customer.ageGroup === "Not specified" ? "" : customer.ageGroup || "",
    });
  };

  // Open Edit Customer modal
  const handleEditClick = (customer) => {
    setSelectedCustomer({
      ...customer,

      // Convert existing customer data into EditCustomer form fields
      fullName: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      gender:
        customer.gender === "Not specified"
          ? ""
          : customer.gender || "",

      city: customer.location
        ? customer.location.split(",")[0].trim()
        : "",

      state: customer.location
        ? customer.location.split(",").slice(1).join(",").trim()
        : "",

      dateOfBirth: customer.dateOfBirth || "",
      pincode: customer.pincode || "",
      notes: customer.notes || "",
      specialOccasions: customer.specialOccasions || [],
    });

    setShowEditCustomer(true);
  };

  // Save edited customer details
  const handleEditCustomer = (data) => {
    setCustomers((prev) =>
      prev.map((customer) =>
        customer.id === selectedCustomer.id
          ? {
              ...customer,

              // Update customer information
              name: data.fullName,
              phone: data.phone,
              email: data.email || "",
              gender: data.gender || "Not specified",

              location:
                [data.city, data.state]
                  .filter(Boolean)
                  .join(", ") || "Not specified",

              dateOfBirth: data.dateOfBirth || "",
              pincode: data.pincode || "",
              notes: data.notes || "",
              specialOccasions: data.specialOccasions || [],
            }
          : customer
      )
    );

    setShowEditCustomer(false);
    setSelectedCustomer(null);
  };

  // Statistics
  const stats = [
    {
      label: "Total Customers",
      value: customers.length,
      note: "All registered customers",
      icon: <Users size={22} />,
      cls: "peach",
    },
    {
      label: "New Customers",
      value: newCount,
      note: "Recently added customers",
      icon: <Sparkles size={22} />,
      cls: "lilac",
    },
    {
      label: "Total Locations",
      value: locations.length,
      note: "Across India",
      icon: <MapPin size={22} />,
      cls: "mint",
    },
    {
      label: "Customer Segments",
      value: segments.size,
      note: "Active groups",
      icon: <LayoutGrid size={22} />,
      cls: "sand",
    },
  ];

  return (
    <div className="cd-page">

      {/* Page Header */}
      <div className="cd-header">
        <div className="cd-header-left">
          <h1>Customers</h1>
          <p>Manage and connect with your customers</p>
        </div>

        <div className="cd-header-right">
          <div className="cd-total">
            <strong>{customers.length}</strong>
            <span>Total customers</span>
          </div>

          <button
            className="cd-export-btn"
            type="button"
            onClick={() =>
              window.alert(
                "Export functionality will be connected soon."
              )
            }
          >
            <FileSpreadsheet size={18} />
            Export Sheet
          </button>

          <button
            className="cd-add-btn"
            type="button"
            onClick={() => setShowAddCustomer(true)}
          >
            <Plus size={19} />
            Add Customer
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="cd-stats">
        {stats.map((s) => (
          <div
            key={s.label}
            className={`cd-stat ${s.cls}`}
          >
            <div className="cd-stat-icon">
              {s.icon}
            </div>

            <div className="cd-stat-content">
              <h4>{s.label}</h4>
              <div className="cd-stat-value">
                {s.value}
              </div>
              <p>{s.note}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Customer Filters */}
      <section className="cd-filters">
        <h2>Find a customer</h2>

        <p>
          Search your directory or narrow down the list.
        </p>

        <div className="cd-filter-row">
          <div className="cd-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search name, phone or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <label>
            Location

            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              <option value="all">All locations</option>

              {locations.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>

          <label>
            Age group

            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value)}
            >
              <option value="all">All ages</option>

              {ageGroups.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>

          <label>
            Gender

            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="all">All genders</option>

              {genders.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Customer Directory */}
      <section className="cd-directory">
        <h2 className="cd-dir-title">
          Customer directory
        </h2>

        <p className="cd-dir-sub">
          Showing {filtered.length} of {customers.length} customers
        </p>

        <div className="cd-grid">
          {filtered.map((c, i) => {
            const color = accents[i % accents.length];

            return (
              <article
                key={c.id}
                className="cd-card"
                style={{ "--accent": color }}
              >
                <div className="cd-card-top">
                  <div className="cd-avatar">
                    {getInitials(c.name)}
                  </div>

                  <div className="cd-card-heading">
                    <h3>{c.name}</h3>

                    <span className="cd-loc">
                      <MapPin size={14} />
                      {c.location || "Not specified"}
                    </span>
                  </div>
                </div>

                <div className="cd-contact">
                  <Phone size={16} />
                  <span>{c.phone || "Not provided"}</span>
                </div>

                <div className="cd-contact">
                  <Mail size={16} />
                  <span>{c.email || "Not provided"}</span>
                </div>

                <div className="cd-meta">
                  <div>
                    <small>AGE GROUP</small>
                    <strong>
                      {c.ageGroup || "Not specified"}
                    </strong>
                  </div>

                  <div>
                    <small>CUSTOMER SINCE</small>
                    <strong>{c.since || "—"}</strong>
                  </div>
                </div>

                <div className="cd-actions">
                  {/* View Button */}
                  <button
                    type="button"
                    className="view"
                    onClick={() => handleViewClick(c)}
                  >
                    <Eye size={16} />
                    View
                  </button>

                  {/* Edit Button */}
                  <button
                    type="button"
                    onClick={() => handleEditClick(c)}
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <p className="cd-empty">
            No customers match your filters.
          </p>
        )}
      </section>

      {/* Add Customer Modal */}
      {showAddCustomer && (
        <AddCustomer
          onClose={() => setShowAddCustomer(false)}
          onSave={handleAddCustomer}
        />
      )}

      {/* View Customer Modal */}
      {viewingCustomer && (
        <ViewCustomer
          customer={viewingCustomer}
          onClose={() => setViewingCustomer(null)}
          onEdit={(c) => {
            setViewingCustomer(null);
            handleEditClick(c);
          }}
        />
      )}

      {/* Edit Customer Modal */}
      {showEditCustomer && selectedCustomer && (
        <EditCustomer
          customer={selectedCustomer}
          onClose={() => {
            setShowEditCustomer(false);
            setSelectedCustomer(null);
          }}
          onSave={handleEditCustomer}
        />
      )}

    </div>
  );
}

export default CustomerDetailsContent;