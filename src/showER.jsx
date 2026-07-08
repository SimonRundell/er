import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import './App.css';
import { Input, Switch, Modal, DatePicker } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { CheckOutlined, CloseOutlined, UpOutlined, DownOutlined } from '@ant-design/icons';
import SelectTitle from './SelectTitle';
import { differenceInYears } from 'date-fns';

dayjs.extend(customParseFormat);

// Derives the Under 18 / Over 70 toggles from a date of birth, so they
// always reflect the member's current age rather than being set by hand.
const getAgeFlags = (dobString) => {
    if (!dobString) return {};
    const age = differenceInYears(new Date(), new Date(dobString));
    return {
        under18: age < 18,
        over70: age >= 70,
    };
};

const DEFAULT_FILTERS = {
    er: false,
    pcc: false,
    resident: false,
    nonResident: false,
    over70: false,
    under18: false,
};

function ShowER({ config, currentUser, setSendErrorMessage, setSendSuccessMessage }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showEditUser, setShowEditUser] = useState(false);
    const [editItem, setEditItem] = useState({});
    const [reLoadData, setReLoadData] = useState(false);
    const [filters, setFilters] = useState(DEFAULT_FILTERS);
    const [searchText, setSearchText] = useState('');
    const [showData, setShowData] = useState(true);
    const [sortConfig, setSortConfig] = useState({ key: 'lastName', direction: 'ascending' });

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);

            try {
                const response = await axios.post(config.api + "/getER.php", {}, {
                    headers: {
                        'Content-Type': 'application/json',
                    },
                });
                //console.log("Response:", response.data);
                if (response.data.status_code !== 200) {
                    setSendErrorMessage("Failed to fetch ER data");
                    return;
                }
                const parsedData = JSON.parse(response.data.message); // Parse the JSON string in the message field
                setData(parsedData);
            } catch (error) {
                console.error("Error fetching ER data:", error);
                setSendErrorMessage("Error fetching ER data");
            } finally {
                setShowData(true);
                setLoading(false);
            }
        };
        fetchData();
    }, [config.api, reLoadData]);

    // All filters, search and sorting are derived from the raw fetched data,
    // so they compose freely instead of clobbering one another.
    const displayedData = useMemo(() => {
        if (!data) return [];

        let result = data;

        if (filters.er) result = result.filter((item) => item.er === 1);
        if (filters.pcc) result = result.filter((item) => item.pcc === 1);
        if (filters.resident) result = result.filter((item) => item.resident === 1);
        if (filters.nonResident) result = result.filter((item) => item.resident === 0 || item.resident === null);
        if (filters.over70) result = result.filter((item) => item.over70 === 1);
        if (filters.under18) result = result.filter((item) => item.under18 === 1);

        if (searchText) {
            result = result.filter(
                (item) =>
                    (item.firstName && item.firstName.toLowerCase().includes(searchText)) ||
                    (item.lastName && item.lastName.toLowerCase().includes(searchText))
            );
        }

        if (sortConfig.key) {
            result = [...result].sort((a, b) => {
                if (a[sortConfig.key] < b[sortConfig.key]) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (a[sortConfig.key] > b[sortConfig.key]) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }

        return result;
    }, [data, filters, searchText, sortConfig]);

    const handleEditLine = (item) => {
        setEditItem({ ...item, ...getAgeFlags(item.dateofBirth) }); // Clone the selected item into editItem, syncing age toggles
        setShowData(false);
        setShowEditUser(true);
    };

    const handleEditChange = (field, value) => {
        setEditItem((prev) => ({
            ...prev,
            [field]: value, // Dynamically update the specific field in editItem
        }));
    };

    const handleFilterChange = (key) => (checked) => {
        setFilters((prev) => ({ ...prev, [key]: checked }));
    };

    const clearFilters = () => {
        setFilters(DEFAULT_FILTERS);
        setSearchText('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        //console.log("Submitting:", editItem);

        try {
            const response = await axios.post(config.api + '/updateER.php', editItem, {
                headers: {
                    'Content-Type': 'application/json',
                },
            });
            //console.log('Response:', response.data);
            if (response.data.status_code === 200) {
                setSendSuccessMessage("Member details updated successfully");
                setReLoadData(!reLoadData); // Refresh the data after update
            } else {
                setSendErrorMessage("Failed to update member details");
            }
        } catch (error) {
            console.error('Error:', error);
            setSendErrorMessage("Network error. Please try again.");
        } finally {
            setLoading(false);
            setShowEditUser(false);
            setShowData(true);
            setEditItem({});
        }
    };

    const handleDelete = () => {
        Modal.confirm({
            title: 'Confirm Deletion',
            content: `Are you sure you want to permanently remove ${editItem.firstName || ''} ${editItem.lastName || ''} from the Electoral Roll? This action cannot be undone.`,
            okText: 'Yes, Delete',
            okButtonProps: { danger: true },
            cancelText: 'Cancel',
            zIndex: 10001, // must sit above the custom .modal overlay (z-index: 10000)
            onOk: async () => {
                try {
                    const response = await axios.post(config.api + '/deleteER.php', { id: editItem.id }, {
                        headers: {
                            'Content-Type': 'application/json',
                        },
                    });
                    if (response.data.status_code === 200) {
                        setSendSuccessMessage(response.data.message);
                        setShowEditUser(false);
                        setShowData(true);
                        setEditItem({});
                        setReLoadData(!reLoadData);
                    } else {
                        setSendErrorMessage("Failed to delete member");
                    }
                } catch (error) {
                    console.error('Error deleting member:', error);
                    setSendErrorMessage("Network error. Please try again.");
                }
            },
        });
    };

    const handleResident = (checked) => {
        setEditItem((prev) => ({ ...prev, resident: checked }));
        setSendSuccessMessage(checked ? "Marked as resident in the parish" : "Marked as non-resident in the parish");
    };

    const handleER = (checked) => {
        setEditItem((prev) => ({ ...prev, er: checked }));
        setSendSuccessMessage(checked ? "Marked as on the parish electoral roll" : "Marked as not on the parish electoral roll");
    };

    const handleCommunicant = (checked) => {
        setEditItem((prev) => ({ ...prev, communicant: checked }));
        setSendSuccessMessage(checked ? "Marked as a communicant member of the church" : "Marked as non-communicant member of the church");
    };

    const handleGDPR = (checked) => {
        setEditItem((prev) => ({ ...prev, gdpr: checked }));
        setSendSuccessMessage(checked ? "GDPR Consent given" : "GDPR Consent withdrawn");
    };

    const handlePCC = (checked) => {
        setEditItem((prev) => ({ ...prev, pcc: checked }));
        setSendSuccessMessage(checked ? "Marked as member of the PCC" : "Not a member of the PCC");
    };

    const handleOver70 = (checked) => {
        setEditItem((prev) => ({ ...prev, over70: checked }));
        setSendSuccessMessage(checked ? "Marked as over 70 years old" : "Marked as not over 70 years old");
    };

    const handleUnder18 = (checked) => {
        setEditItem((prev) => ({ ...prev, under18: checked }));
        setSendSuccessMessage(checked ? "Marked as under 18 years old" : "Marked as not under 18 years old");
    };

    const onChangePCCEnd = (e) => {
        const selectedYear = e.target.value; // Get the selected value from the dropdown
        setEditItem((prev) => ({ ...prev, pccEnd: selectedYear })); // Update the state with the selected year
    };

    const handleDateChange = (field, date) => {
        const value = date ? date.format('YYYY-MM-DD') : null; // Send as 'YYYY-MM-DD' to the backend
        setEditItem((prev) => ({
            ...prev,
            [field]: value,
            ...(field === 'dateofBirth' ? getAgeFlags(value) : {}),
        }));
    };

    const handleSearch = (e) => {
        setSearchText(e.target.value.toLowerCase());
    };

    const handleSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const addMember = () => {
        setShowData(false);
        setEditItem({});
        setShowEditUser(true);
    }

    const closeEditUser = () => {
        setShowEditUser(false);
        setShowData(true);
        setEditItem({});
    }

    return (
        <>
            {loading && <div className="spinner"></div>}

            {data && showData && (
                <div className="data-container">
                    <div className="er-toolbar">
                        <h2>Electoral Roll</h2>
                        <div className="er-toolbar-actions">
                            <button onClick={addMember}>Add Member</button>
                            <button className="button-small" onClick={() => window.print()} title="Print">
                                <span role="img" aria-label="print" style={{ fontSize: '18px' }}>🖨️</span>
                            </button>
                        </div>
                    </div>

                    <div className="er-controls">
                        <Input
                            size="small"
                            value={searchText}
                            onChange={handleSearch}
                            allowClear
                            placeholder="Search first or last name"
                            className="data-input"
                        />

                        <div className="filter-container">
                            <label className="filter-toggle">
                                <Switch
                                    size="small"
                                    checked={filters.er}
                                    onChange={handleFilterChange('er')}
                                    checkedChildren={<CheckOutlined />}
                                    unCheckedChildren={<CloseOutlined />}
                                />
                                <span>On ER</span>
                            </label>
                            <label className="filter-toggle">
                                <Switch
                                    size="small"
                                    checked={filters.pcc}
                                    onChange={handleFilterChange('pcc')}
                                    checkedChildren={<CheckOutlined />}
                                    unCheckedChildren={<CloseOutlined />}
                                />
                                <span>PCC</span>
                            </label>
                            <label className="filter-toggle">
                                <Switch
                                    size="small"
                                    checked={filters.resident}
                                    onChange={handleFilterChange('resident')}
                                    checkedChildren={<CheckOutlined />}
                                    unCheckedChildren={<CloseOutlined />}
                                />
                                <span>Resident</span>
                            </label>
                            <label className="filter-toggle">
                                <Switch
                                    size="small"
                                    checked={filters.nonResident}
                                    onChange={handleFilterChange('nonResident')}
                                    checkedChildren={<CheckOutlined />}
                                    unCheckedChildren={<CloseOutlined />}
                                />
                                <span>Non-Resident</span>
                            </label>
                            <label className="filter-toggle">
                                <Switch
                                    size="small"
                                    checked={filters.over70}
                                    onChange={handleFilterChange('over70')}
                                    checkedChildren={<CheckOutlined />}
                                    unCheckedChildren={<CloseOutlined />}
                                />
                                <span>Over 70s</span>
                            </label>
                            <label className="filter-toggle">
                                <Switch
                                    size="small"
                                    checked={filters.under18}
                                    onChange={handleFilterChange('under18')}
                                    checkedChildren={<CheckOutlined />}
                                    unCheckedChildren={<CloseOutlined />}
                                />
                                <span>Under 18s</span>
                            </label>
                            <button className="button-small clear-filters" onClick={clearFilters}>Clear</button>
                        </div>
                    </div>

                    <p className="small result-count">{displayedData.length} of {data.length} members shown</p>

                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>On ER</th>
                                <th onClick={() => handleSort('firstName')} style={{ cursor: 'pointer' }}>
                                    First Name {sortConfig.key === 'firstName' && (sortConfig.direction === 'ascending' ? <UpOutlined /> : <DownOutlined />)}
                                </th>
                                <th onClick={() => handleSort('lastName')} style={{ cursor: 'pointer' }}>
                                    Last Name {sortConfig.key === 'lastName' && (sortConfig.direction === 'ascending' ? <UpOutlined /> : <DownOutlined />)}
                                </th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Mobile</th>
                                <th colSpan="3">Address</th>
                                <th>Postcode</th>
                            </tr>
                        </thead>
                        <tbody>
                            {displayedData.map((item) => (
                                <tr key={item.id} onClick={() => handleEditLine(item)}>
                                    <td>{item.id}</td>
                                    <td>{item.er ? <CheckOutlined /> : null}</td>
                                    <td>{item.firstName}</td>
                                    <td>{item.lastName}</td>
                                    <td>{item.email}</td>
                                    <td>{item.tel}</td>
                                    <td>{item.mobile}</td>
                                    <td>{item.address1}</td>
                                    <td>{item.address2}</td>
                                    <td>{item.address3}</td>
                                    <td>{item.postcode}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {showEditUser && (
                <div className="modal" onClick={(e) => { if (e.target === e.currentTarget) closeEditUser(); }}>
                    <div className="modal-content">
                        <h2>Edit</h2>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Name</label>
                                <div className="two-inputs">
                                    <SelectTitle
                                        config={config}
                                        memberTitle={editItem.title}
                                        setMemberTitle={(title) => handleEditChange('title', title)}
                                        setSendErrorMessage={setSendErrorMessage}
                                        setSendSuccessMessage={setSendSuccessMessage}
                                    />
                                    <input
                                        type="text"
                                        value={editItem.firstName || ''}
                                        onChange={(e) => handleEditChange('firstName', e.target.value)}
                                        placeholder="First Name"
                                    />
                                    <input
                                        type="text"
                                        value={editItem.lastName || ''}
                                        onChange={(e) => handleEditChange('lastName', e.target.value)}
                                        placeholder="Last Name"
                                        className="bold"
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <div className="two-inputs">
                                    <label>Date of Birth</label>
                                    <div
                                        className="date-picker more-space"
                                        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                                    >
                                        <DatePicker
                                            value={editItem.dateofBirth ? dayjs(editItem.dateofBirth) : null}
                                            onChange={(date) => handleDateChange('dateofBirth', date)}
                                            format={config.dateFormat}
                                            placeholder="Select Date of Birth"
                                            className="dob"
                                            allowClear
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="form-group">
                                <div className="two-inputs">
                                    <label>Under 18</label>
                                    <Switch
                                        className="switch"
                                        checked={editItem.under18 || false}
                                        onChange={handleUnder18}
                                        checkedChildren={<CheckOutlined />}
                                        unCheckedChildren={<CloseOutlined />}
                                    />
                                    <label>Over 70</label>
                                    <Switch
                                        className="switch"
                                        checked={editItem.over70 || false}
                                        onChange={handleOver70}
                                        checkedChildren={<CheckOutlined />}
                                        unCheckedChildren={<CloseOutlined />}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <div className="admin-switch">
                                <div className="address-container">
                                <label>Address</label>
                                    <input
                                        type="text"
                                        value={editItem.address1 || ''}
                                        onChange={(e) => handleEditChange('address1', e.target.value)}
                                        placeholder="Address"
                                    />
                                    <input
                                        type="text"
                                        value={editItem.address2 || ''}
                                        onChange={(e) => handleEditChange('address2', e.target.value)}
                                        placeholder=""
                                    />
                                    <input
                                        type="text"
                                        value={editItem.address3 || ''}
                                        onChange={(e) => handleEditChange('address3', e.target.value)}
                                        placeholder=""
                                    />
                                    <input
                                        type="text"
                                        value={editItem.postcode || ''}
                                        onChange={(e) => handleEditChange('postcode', e.target.value)}
                                        placeholder="Postcode"
                                    />
                                </div>
                                <div className="switches-container">
                                    <div className="toggle-row">
                                        <label className='biglabel'>Resident</label>
                                        <Switch
                                            className="switch"
                                            checked={editItem.resident || false}
                                            onChange={handleResident}
                                            checkedChildren={<CheckOutlined />}
                                            unCheckedChildren={<CloseOutlined />}
                                        />
                                    </div>
                                    <div className="toggle-row">
                                        <label className='biglabel'>Electoral Roll</label>
                                        <Switch
                                            className="switch"
                                            checked={editItem.er || false}
                                            onChange={handleER}
                                            checkedChildren={<CheckOutlined />}
                                            unCheckedChildren={<CloseOutlined />}
                                        />
                                    </div>
                                    <div className="toggle-row">
                                        <label className='biglabel'>Communicant</label>
                                        <Switch
                                            className="switch"
                                            checked={editItem.communicant || false}
                                            onChange={handleCommunicant}
                                            checkedChildren={<CheckOutlined />}
                                            unCheckedChildren={<CloseOutlined />}
                                        />
                                    </div>
                                    <div className="toggle-row">
                                        <label className='biglabel'>GDPR Consent</label>
                                        <Switch
                                            className="switch"
                                            checked={editItem.gdpr || false}
                                            onChange={handleGDPR}
                                            checkedChildren={<CheckOutlined />}
                                            unCheckedChildren={<CloseOutlined />}
                                        />
                                    </div>
                                    <div className="toggle-row">
                                        <label className='biglabel'>PCC Member</label>
                                        <Switch
                                            className="switch"
                                            checked={editItem.pcc || false}
                                            onChange={handlePCC}
                                            checkedChildren={<CheckOutlined />}
                                            unCheckedChildren={<CloseOutlined />}
                                        />
                                    </div>
                                    {!!editItem.pcc && (
                                        <div className="toggle-row">
                                            <label className='biglabel'>PCC End Date</label>
                                            <select
                                                onChange={onChangePCCEnd}
                                                value={editItem.pccEnd || ''}
                                            >
                                            <option key={2025} value={2025}>2025</option>
                                            <option key={2026} value={2026}>2026</option>
                                            <option key={2027} value={2027}>2027</option>
                                            <option key={2028} value={2028}>2028</option>
                                            <option key={2029} value={2029}>2029</option>
                                            <option key={2030} value={2030}>2030</option>
                                            <option key={2031} value={2031}>2031</option>
                                            <option key={2032} value={2032}>2032</option>
                                            <option key={2033} value={2033}>2033</option>
                                            <option key={2034} value={2034}>2034</option>
                                            <option key={2035} value={2035}>2035</option>
                                            <option key={2036} value={2036}>2036</option>
                                            <option key={2037} value={2037}>2037</option>
                                            </select>
                                        </div>
                                    )}
                                </div>
                            </div>
                            </div>
                            <div className="form-group">
                            <div className="two-inputs">
                            <label>Email</label>
                                <input
                                    type="email"
                                    value={editItem.email || ''}
                                    onChange={(e) => handleEditChange('email', e.target.value)}
                                    placeholder="Email"
                                />
                            </div>
                            </div>
                            <div className="form-group">
                            <div className="two-inputs">
                                <label>Phone</label>
                                    <input
                                        type="text"
                                        value={editItem.tel || ''}
                                        onChange={(e) => handleEditChange('tel', e.target.value)}
                                        placeholder="Home Phone"
                                    />

                                        <label>Mobile</label>
                                    <input
                                        type="text"
                                        value={editItem.mobile || ''}
                                        onChange={(e) => handleEditChange('mobile', e.target.value)}
                                        placeholder="Mobile Phone"
                                    />

                            </div>
                            </div>
                            <div className="modal-actions">
                                <button type="submit">Update</button>
                                <button type="button" className="left-gap" onClick={closeEditUser}>
                                    Cancel
                                </button>
                                {editItem.id && (
                                    <button type="button" className="left-gap danger-button" onClick={handleDelete}>
                                        Delete
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}

export default ShowER;
