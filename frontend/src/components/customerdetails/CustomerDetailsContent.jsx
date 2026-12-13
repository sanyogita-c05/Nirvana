import { useEffect, useMemo, useState } from "react";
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
import toast from "react-hot-toast";

// import { customers as customerData } from "../../data/customers";
import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from "../../api/customerApi";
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

    const NEW_CUSTOMER_DAYS = 30;

// "2022-03-12T00:00:00.000Z" -> "2022-03-12" (what <input type="date"> needs)
const toDateInput = (value) => (value ? String(value).slice(0, 10) : "");

const getAgeGroup = (dateOfBirth) => {
  if (!dateOfBirth) return "";

  const dob = new Date(dateOfBirth);
  if (isNaN(dob.getTime())) return "";

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();

  const hadBirthdayThisYear =
    today.getMonth() > dob.getMonth() ||
    (today.getMonth() === dob.getMonth() && today.getDate() >= dob.getDate());

  if (!hadBirthdayThisYear) age -= 1;

  if (age < 18) return "Under 18";
  if (age <= 24) return "18-24";
  if (age <= 34) return "25-34";
  if (age <= 44) return "35-44";
  if (age <= 54) return "45-54";
  return "55+";
};

// Turns a customer from the API into the shape these pages use
const toUiCustomer = (c) => {
  const created = new Date(c.createdAt);

  return {
    ...c,
    id: c._id,
    fullName: c.name,
    location: [c.city, c.state].filter(Boolean).join(", "),
    ageGroup: getAgeGroup(c.dateOfBirth),
    since: created.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    isNew:
      Date.now() - created.getTime() < NEW_CUSTOMER_DAYS * 24 * 60 * 60 * 1000,
    dateOfBirth: toDateInput(c.dateOfBirth),
    specialOccasions: (c.specialOccasions || []).map((o) => ({
      ...o,
      date: toDateInput(o.date),
    })),
  };
};

// Builds the request body the backend expects from Add / Edit form data
const toApiPayload = (data) => ({
  name: data.fullName,
  phone: data.phone,
  email: data.email || "",
  gender: data.gender || "",
  dateOfBirth: data.dateOfBirth || null,
  city: data.city || "",
  state: data.state || "",
  pincode: data.pincode || "",
  notes: data.notes || "",
  specialOccasions: (data.specialOccasions || []).map(
    ({ type, name, date }) => ({ type, name, date })
  ),
});

const getErrorMessage = (err, fallback) =>
  err.response?.data?.message || fallback;

function CustomerDetailsContent() {
  // const [customers, setCustomers] = useState(customerData);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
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

    // Load customers from the backend
  useEffect(() => {
    getCustomers()
      .then((res) => setCustomers(res.data.data.map(toUiCustomer)))
      .catch((err) =>
        setLoadError(getErrorMessage(err, "Failed to load customers."))
      )
      .finally(() => setLoading(false));
  }, []);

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

  // // Delete customer
  // const handleDelete = (id) => {
  //   if (
  //     window.confirm(
  //       "Are you sure you want to delete this customer?"
  //     )
  //   ) {
  //     setCustomers((prev) =>
  //       prev.filter((customer) => customer.id !== id)
  //     );
  //   }
  // };

  // // Add customer from AddCustomer form
  // const handleAddCustomer = (data) => {
  //   const newCustomer = {
  //     id: Date.now(),
  //     name: data.fullName,
  //     phone: data.phone,
  //     email: data.email || "",
  //     gender: data.gender || "Not specified",

  //     location:
  //       [data.city, data.state]
  //         .filter(Boolean)
  //         .join(", ") || "Not specified",

  //     ageGroup: "Not specified",
  //     since: new Date().getFullYear().toString(),
  //     segment: "New",
  //     isNew: true,

  //     dateOfBirth: data.dateOfBirth || "",
  //     pincode: data.pincode || "",
  //     notes: data.notes || "",
  //     specialOccasions: data.specialOccasions || [],
  //   };

  //   setCustomers((prev) => [newCustomer, ...prev]);
  //   setShowAddCustomer(false);
  // };

  // // Open View Customer modal
  // const handleViewClick = (customer) => {
  //   const parts = (customer.location || "").split(",");

  //   setViewingCustomer({
  //     ...customer,
  //     fullName: customer.name || "",
  //     gender:
  //       customer.gender === "Not specified" ? "" : customer.gender || "",
  //     city: parts[0] ? parts[0].trim() : "",
  //     state: parts.slice(1).join(",").trim(),
  //     ageGroup:
  //       customer.ageGroup === "Not specified" ? "" : customer.ageGroup || "",
  //   });
  // };

  // // Open Edit Customer modal
  // const handleEditClick = (customer) => {
  //   setSelectedCustomer({
  //     ...customer,

  //     // Convert existing customer data into EditCustomer form fields
  //     fullName: customer.name || "",
  //     phone: customer.phone || "",
  //     email: customer.email || "",
  //     gender:
  //       customer.gender === "Not specified"
  //         ? ""
  //         : customer.gender || "",

  //     city: customer.location
  //       ? customer.location.split(",")[0].trim()
  //       : "",

  //     state: customer.location
  //       ? customer.location.split(",").slice(1).join(",").trim()
  //       : "",

  //     dateOfBirth: customer.dateOfBirth || "",
  //     pincode: customer.pincode || "",
  //     notes: customer.notes || "",
  //     specialOccasions: customer.specialOccasions || [],
  //   });

  //   setShowEditCustomer(true);
  // };

  // // Save edited customer details
  // const handleEditCustomer = (data) => {
  //   setCustomers((prev) =>
  //     prev.map((customer) =>
  //       customer.id === selectedCustomer.id
  //         ? {
  //             ...customer,

  //             // Update customer information
  //             name: data.fullName,
  //             phone: data.phone,
  //             email: data.email || "",
  //             gender: data.gender || "Not specified",

  //             location:
  //               [data.city, data.state]
  //                 .filter(Boolean)
  //                 .join(", ") || "Not specified",

  //             dateOfBirth: data.dateOfBirth || "",
  //             pincode: data.pincode || "",
  //             notes: data.notes || "",
  //             specialOccasions: data.specialOccasions || [],
  //           }
  //         : customer
  //     )
  //   );

  //   setShowEditCustomer(false);
  //   setSelectedCustomer(null);
  // };

    // Delete customer
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this customer?")) {
      return;
    }

    try {
      await deleteCustomer(id);
      setCustomers((prev) => prev.filter((customer) => customer.id !== id));
    } catch (err) {
      window.alert(getErrorMessage(err, "Failed to delete customer."));
    }
  };

  // Add customer. Throws on failure, so AddCustomer keeps the form open.
  const handleAddCustomer = async (data) => {
    const res = await createCustomer(toApiPayload(data));
    setCustomers((prev) => [toUiCustomer(res.data.data), ...prev]);
  };

  // Customers already have fullName / city / state from toUiCustomer
  const handleViewClick = (customer) => {
    setViewingCustomer(customer);
  };

  const handleEditClick = (customer) => {
    setSelectedCustomer(customer);
    setShowEditCustomer(true);
  };

  // Save edited customer. On error the modal stays open.
  const handleEditCustomer = async (data) => {
    try {
      const res = await updateCustomer(
        selectedCustomer.id,
        toApiPayload(data)
      );
      const updated = toUiCustomer(res.data.data);

      setCustomers((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      setShowEditCustomer(false);
      setSelectedCustomer(null);
    } catch (err) {
      window.alert(getErrorMessage(err, "Failed to update customer."));
    }
  };

    // Download the customers currently shown (search + filters apply),
  // as a CSV that opens in Excel, same as the Orders export.
  const handleExport = () => {
    if (filtered.length === 0) {
      toast.error("There are no customers to download yet.");
      return;
    }

    const formatDate = (value) =>
      value ? new Date(value).toLocaleDateString("en-IN") : "";

    const headers = [
      "Name", "Phone", "Email", "Gender", "Date of Birth", "Age Group",
      "City", "State", "Pincode", "Special Occasions", "Notes", "Customer Since",
    ];

    const rows = filtered.map((c) => [
      c.name || "",
      c.phone || "",
      c.email || "",
      c.gender || "",
      formatDate(c.dateOfBirth),
      c.ageGroup || "",
      c.city || "",
      c.state || "",
      c.pincode || "",
      (c.specialOccasions || [])
        .map((o) => `${o.name}: ${formatDate(o.date)}`)
        .join(" | "),
      c.notes || "",
      c.since || "",
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    // \uFEFF tells Excel the file is UTF-8, so names in Hindi/Marathi
    // and characters like ₹ show correctly
    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `customers-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    toast.success("Your customer list has been downloaded. Check your Downloads folder.");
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
            onClick={handleExport}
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

                {loading && <p className="cd-empty">Loading customers...</p>}
        {loadError && <p className="cd-empty">{loadError}</p>}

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

        {!loading && !loadError && filtered.length === 0 && (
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