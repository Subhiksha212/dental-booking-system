import { useEffect, useState } from "react";
import "../styles/AssignDoctor.css";
import Sidebar from "../components/Sidebar.js";
import "../styles/DoctorTable.css";
import api from "../../utils/api";

function AssignDoctor() {
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);

  const emptyDoctor = {
    emp_id: "",
    name: "",
    email: "",
    phone_primary: "",
    phone_secondary: "",
    designation: "",
    department_id: "",
    specialization: "",
    role_title: "",
    experience: "",
    role: "doctor"
  };

  const PORTAL_ROLES = [
    { value: "doctor", label: "Doctor" },
    { value: "hod", label: "HOD" },
    { value: "junior_resident", label: "Junior Resident" },
    { value: "intermediate_op", label: "Intermediate OP" },
  ];
const [doctor, setDoctor] = useState(emptyDoctor);
  const [customDepartment, setCustomDepartment] = useState("");
const [isOtherDepartment, setIsOtherDepartment] = useState(false);

  // Fetch all active doctors from our backend
  const fetchDoctors = async () => {
    try {
      const json = await api("/doctors");
      if (json.success) setDoctors(json.data);
    } catch (err) {
      console.error("Error fetching doctors:", err);
    }
  };

  const fetchDepartments = async () => {
    try {
      const json = await api("/doctors/departments");
      if (json.success) setDepartments(json.data);
    } catch (err) {
      console.error("Error fetching departments:", err);
    }
  };

  useEffect(() => {
    fetchDoctors();
    fetchDepartments();
  }, []);

  const handleChange = (e) => {
    setDoctor({ ...doctor, [e.target.name]: e.target.value });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditId(null);
    setDoctor(emptyDoctor);
    setCustomDepartment("");
    setIsOtherDepartment(false);
  };

  // Add or update doctor
  const handleSubmit = async () => {
    const departmentFilled = isOtherDepartment ? customDepartment.trim() : doctor.department_id;
    if (
      !doctor.emp_id.trim() ||
      !doctor.name.trim() ||
      !doctor.email.trim() ||
      !doctor.phone_primary.trim() ||
      !doctor.designation.trim() ||
      !departmentFilled ||
      !doctor.specialization.trim() ||
      !doctor.role_title.trim()
    ) {
      alert("Please fill all required fields.");
      return;
    }

    try {
      const endpoint = editId ? `/doctors/${editId}` : "/doctors";
      const method = editId ? "PUT" : "POST";

      const payload = isOtherDepartment
        ? { ...doctor, department_id: undefined, custom_department: customDepartment.trim() }
        : doctor;

      const json = await api(endpoint, {
        method,
        body: JSON.stringify(payload)
      });

      if (json.success) {
        alert(editId ? "Doctor updated successfully" : "Doctor added successfully");
        fetchDoctors();
        closeForm();
      } else {
        alert(json.message || "Something went wrong");
      }
    } catch (err) {
      console.error("Submit error:", err);
    }
  };

  // Load doctor into form for editing
  const handleEdit = (doc) => {
    setEditId(doc.id);
    setDoctor({
      emp_id: doc.emp_id || "",
      name: doc.name || "",
      email: doc.email || "",
      phone_primary: doc.phone_primary || "",
      phone_secondary: doc.phone_secondary || "",
      designation: doc.designation || "",
      department_id: doc.department_id || "",
      specialization: doc.specialization || "",
      role_title: doc.role_title || "",
      experience: doc.experience || "",
      role: doc.loginRole || "doctor"
    });
    setShowForm(true);
  };

  // Soft delete doctor
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this doctor?")) return;
    try {
      const json = await api(`/doctors/${id}`, { method: "DELETE" });
      if (json.success) {
        alert("Doctor deleted successfully");
        fetchDoctors();
      } else {
        alert(json.message || "Delete failed");
      }
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  return (
    <div className="layout">
      <Sidebar />
      <div className="dashboard">

        <div className="assign-btn-container">
          <button className="docassign-btn" onClick={() => setShowForm(true)}>
            Assign an Employee
          </button>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="assign-modal-backdrop" onClick={closeForm}>
            <div className="assign-modal" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={closeForm}>✕</button>
              <div className="form-card">
                <h2>{editId ? "Edit Employee" : "Assign an Employee"}</h2>

                <div className="form-group">
                  <label>Emp ID</label>
                  <input type="text" name="emp_id" placeholder="Enter employee ID"
                    value={doctor.emp_id} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Name</label>
                  <input type="text" name="name" placeholder="Enter name"
                    value={doctor.name} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Email</label>
                  <input type="email" name="email" placeholder="Enter email"
                    value={doctor.email} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Primary Phone</label>
                  <input type="text" name="phone_primary" placeholder="Enter primary phone"
                    value={doctor.phone_primary} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Secondary Phone (Optional)</label>
                  <input type="text" name="phone_secondary" placeholder="Enter secondary phone"
                    value={doctor.phone_secondary} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Designation</label>
                  <input type="text" name="designation" placeholder="Enter designation"
                    value={doctor.designation} onChange={handleChange} />
                </div>

                {/* Department dropdown loaded from backend */}
                <div className="form-group">
  <label>Department</label>

  {!isOtherDepartment ? (
    <select
      name="department_id"
      value={doctor.department_id}
      onChange={(e) => {
        if (e.target.value === "other") {
          setIsOtherDepartment(true);
          setCustomDepartment("");
        } else {
          handleChange(e);
        }
      }}
    >
      <option value="">Select Department</option>

      {departments.map((dep) => (
        <option key={dep.id} value={dep.id}>
          {dep.name}
        </option>
      ))}

      <option value="other">Other</option>
    </select>
  ) : (
    <div style={{ width: "100%" }}>
      <input
        type="text"
        placeholder="Enter Department Name"
        value={customDepartment}
        onChange={(e) => setCustomDepartment(e.target.value)}
      />

      <button
        type="button"
        className="change-dept-btn"
        onClick={() => {
          setIsOtherDepartment(false);
          setCustomDepartment("");
        }}
      >
        ← Choose from existing departments
      </button>
    </div>
  )}
</div>

                <div className="form-group">
                  <label>Specialization</label>
                  <input type="text" name="specialization" placeholder="Enter specialization"
                    value={doctor.specialization} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Role</label>
                  <input type="text" name="role_title" placeholder="Enter role"
                    value={doctor.role_title} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Portal Access</label>
                  <select name="role" value={doctor.role} onChange={handleChange}>
                    {PORTAL_ROLES.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Experience</label>
                  <input type="text" name="experience" placeholder="e.g. 5+ Years"
                    value={doctor.experience} onChange={handleChange} />
                </div>

                <div className="form-actions">
                  <button className="submit-btn" onClick={handleSubmit}>
                    {editId ? "Update Employee" : "Assign an Employee"}
                  </button>
                  <button className="backk-btn" onClick={closeForm}>Cancel</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Doctors Table */}
        <div className="doctors-container">
          <h2 className="title">Employee List</h2>
          <table className="doctors-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Employee Name</th>
                <th>Emp ID</th>
                <th>Designation</th>
                <th>Department</th>
                <th>Email</th>
                <th>Phone Number</th>
                <th>Portal Access</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.length > 0 ? (
                doctors.map((doc, index) => (
                  <tr key={doc.id}>
                    <td>{index + 1}</td>
                    <td>{doc.name}</td>
                    <td>{doc.emp_id}</td>
                    <td>{doc.designation}</td>
                    <td>{doc.department}</td>
                    <td>{doc.email}</td>
                    <td>{doc.phone_primary}</td>
                    <td>{PORTAL_ROLES.find((r) => r.value === doc.loginRole)?.label || doc.loginRole}</td>
                    <td>
                      <button className="edit-btn" onClick={() => handleEdit(doc)}>Edit</button>
                      <button className="delete-btn" onClick={() => handleDelete(doc.id)}>Delete</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="no-data">No doctors available</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
}

export default AssignDoctor;