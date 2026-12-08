
import React, { useEffect, useState } from "react";
import "./App.css";

function App() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [draggedId, setDraggedId] = useState(null);
    const [saving, setSaving] = useState(false);

    const columns = [
        {
            id: "todo",
            title: "To Do",
            subtitle: "Things to get started",
            color: "blue",
            icon: "○"
        },
        {
            id: "progress",
            title: "In Progress",
            subtitle: "Currently working on",
            color: "orange",
            icon: "◷"
        },
        {
            id: "done",
            title: "Done",
            subtitle: "Successfully completed",
            color: "green",
            icon: "✓"
        }
    ];

    // Fetch tasks from backend
    useEffect(() => {
        fetch("http://localhost:5000/api/tasks")
            .then(res => {
                if (!res.ok) throw new Error("Unable to load tasks");
                return res.json();
            })
            .then(data => setTasks(data))
            .catch(error => console.log(error))
            .finally(() => setLoading(false));
    }, []);

    // Calculate task counts
    const completed = tasks.filter(
        task => task.column === "done"
    ).length;

    const progress = tasks.length
        ? Math.round((completed / tasks.length) * 100)
        : 0;

    // Start dragging a card
    const handleDragStart = (e, id) => {
        setDraggedId(id);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(id));
    };

    // Allow dropping
    const handleDragOver = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    };

    // Move and reorder cards
    const handleDrop = async (e, columnId, targetId = null) => {
        e.preventDefault();
        e.stopPropagation();

        const id = draggedId ?? Number(
            e.dataTransfer.getData("text/plain")
        );

        if (id === null || Number.isNaN(id)) return;

        const originalTasks = [...tasks];
        const draggedTask = tasks.find(task => task.id === id);

        if (!draggedTask) return;

        // Remove dragged card
        const remaining = tasks.filter(task => task.id !== id);

        // Get destination cards
        const destination = remaining
            .filter(task => task.column === columnId)
            .sort((a, b) => a.position - b.position);

        // Find the new position
        let index = targetId === null
            ? destination.length
            : destination.findIndex(task => task.id === targetId);

        if (index < 0) index = destination.length;

        // Insert card at new position
        destination.splice(index, 0, {
            ...draggedTask,
            column: columnId
        });

        // Recalculate all positions
        const finalTasks = [];

        columns.forEach(column => {
            const columnTasks = column.id === columnId
                ? destination
                : remaining
                    .filter(task => task.column === column.id)
                    .sort((a, b) => a.position - b.position);

            columnTasks.forEach((task, position) => {
                finalTasks.push({
                    ...task,
                    position
                });
            });
        });

        setTasks(finalTasks);
        setDraggedId(null);
        setSaving(true);

        // Save changes through API
        try {
            const response = await fetch(
                "http://localhost:5000/api/tasks/reorder",
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        tasks: finalTasks
                    })
                }
            );

            if (!response.ok) {
                throw new Error("Could not save changes");
            }
        } catch (error) {
            console.error(error);
            setTasks(originalTasks);
            alert("Changes could not be saved. Please try again.");
        } finally {
            setSaving(false);
        }
    };

    // Search tasks
    const filteredTasks = tasks.filter(task =>
        task.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="app-layout">

            {/* Sidebar */}
            <aside className="sidebar">

                <div className="brand">
                    <div className="brand-logo">K</div>
                    <span>TaskFlow</span>
                </div>

                <div className="workspace-label">
                    WORKSPACE
                </div>

                <div className="side-link active">
                    <span>▦</span>
                    My Kanban Board
                </div>

                <div className="side-link">
                    <span>◷</span>
                    My Tasks
                </div>

                <div className="side-link">
                    <span>⚙</span>
                    Settings
                </div>

                <div className="sidebar-bottom">
                    <div className="profile">
                        <div className="avatar">U</div>
                        <div>
                            <strong>My Workspace</strong>
                            <small>Student Account</small>
                        </div>
                    </div>
                </div>

            </aside>

            {/* Main Content */}
            <main className="main-content">

                {/* Header */}
                <header className="topbar">
                    <div>
                        <p className="breadcrumb">Workspace / Projects</p>
                        <h1>My Kanban Board</h1>
                        <p className="page-subtitle">
                            Organize your tasks and track your progress.
                        </p>
                    </div>

                    <div className="header-right">
                        <div className="user-avatar">U</div>
                    </div>
                </header>

                {/* Statistics */}
                <section className="stats-grid">

                    <div className="stat-card">
                        <div className="stat-icon purple">▦</div>
                        <div>
                            <p>Total Tasks</p>
                            <h2>{tasks.length}</h2>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon blue">○</div>
                        <div>
                            <p>To Do</p>
                            <h2>
                                {tasks.filter(t => t.column === "todo").length}
                            </h2>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon orange">◷</div>
                        <div>
                            <p>In Progress</p>
                            <h2>
                                {tasks.filter(t => t.column === "progress").length}
                            </h2>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon green">✓</div>
                        <div>
                            <p>Completed</p>
                            <h2>{completed}</h2>
                        </div>
                    </div>

                </section>

                {/* Progress Section */}
                <section className="progress-section">
                    <div className="progress-info">
                        <div>
                            <h3>Project Progress</h3>
                            <p>Overall task completion</p>
                        </div>
                        <strong>{progress}%</strong>
                    </div>

                    <div className="progress-track">
                        <div
                            className="progress-fill"
                            style={{ width: `${progress}%` }}
                        ></div>
                    </div>
                </section>

                {/* Board Toolbar */}
                <div className="board-toolbar">
                    <div>
                        <h2>Task Board</h2>
                        <p>Drag and drop cards to update their status.</p>
                    </div>

                    <input
                        type="text"
                        className="search-box"
                        placeholder="Search tasks..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>

                {/* Kanban Columns */}
                {loading ? (
                    <div className="loading">Loading your tasks...</div>
                ) : (
                    <section className="kanban-board">

                        {columns.map(column => {

                            const columnTasks = filteredTasks
                                .filter(task => task.column === column.id)
                                .sort((a, b) => a.position - b.position);

                            return (
                                <div
                                    className={`kanban-column ${column.color}`}
                                    key={column.id}
                                    onDragOver={handleDragOver}
                                    onDrop={e =>
                                        handleDrop(e, column.id)
                                    }
                                >

                                    {/* Column Header */}
                                    <div className="column-header">
                                        <div className="column-title">
                                            <span className="column-icon">
                                                {column.icon}
                                            </span>
                                            <h3>{column.title}</h3>
                                            <span className="task-count">
                                                {columnTasks.length}
                                            </span>
                                        </div>

                                        <p>{column.subtitle}</p>
                                    </div>

                                    {/* Task Cards */}
                                    <div className="task-list">

                                        {columnTasks.map(task => (

                                            <div
                                                className={`task-card ${
                                                    draggedId === task.id
                                                        ? "dragging"
                                                        : ""
                                                }`}
                                                key={task.id}
                                                draggable="true"
                                                onDragStart={e =>
                                                    handleDragStart(e, task.id)
                                                }
                                                onDragEnd={() =>
                                                    setDraggedId(null)
                                                }
                                                onDragOver={handleDragOver}
                                                onDrop={e =>
                                                    handleDrop(
                                                        e,
                                                        column.id,
                                                        task.id
                                                    )
                                                }
                                            >

                                                <div className="task-top">
                                                    <span className="task-id">
                                                        TASK #{task.id}
                                                    </span>
                                                    <span className="drag-icon">
                                                        ⠿
                                                    </span>
                                                </div>

                                                <h4>{task.title}</h4>

                                                <div className="task-footer">
                                                    <div className="mini-avatar">
                                                        U
                                                    </div>
                                                    <span>My Workspace</span>
                                                </div>

                                            </div>

                                        ))}

                                        {columnTasks.length === 0 && (
                                            <div className="empty-state">
                                                <span>＋</span>
                                                <p>No tasks here</p>
                                                <small>
                                                    Drag a card here
                                                </small>
                                            </div>
                                        )}

                                    </div>

                                </div>
                            );
                        })}

                    </section>
                )}

                <footer className="footer">
                    <span>TaskFlow · Project Management</span>
                    <span>
                        {saving ? "Saving changes..." : "✓ All changes saved"}
                    </span>
                </footer>

            </main>
        </div>
    );
}

export default App;
