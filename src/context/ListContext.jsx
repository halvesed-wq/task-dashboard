import React, { createContext, useContext } from 'react';
import { DataHydrationService } from '../common/utils/DataHydrationService';
import { usePersistentState } from '../common/hooks/usePersistentState';
import { STORAGE_KEYS } from '../common/utils/storage';

const DEFAULT_LIST = { id: 'default', title: 'All Tasks', filters: [] };

const isTaskListArray = (value) =>
  Array.isArray(value) &&
  value.every(
    (list) =>
      list &&
      typeof list === 'object' &&
      typeof list.id === 'string' &&
      Array.isArray(list.filters)
  );

// The default list can't be deleted, so make sure it always exists
const ensureDefaultList = (lists) =>
  lists.some((list) => list.id === DEFAULT_LIST.id)
    ? lists
    : [DEFAULT_LIST, ...lists];

// Create the list context
const ListContext = createContext();

// Custom hook for using list context
export const useListContext = () => useContext(ListContext);

// List provider component
export const ListProvider = ({ children }) => {
  // Saved lists (localStorage) win; otherwise use sample data or the default list
  const [taskLists, setTaskLists] = usePersistentState(
    STORAGE_KEYS.taskLists,
    () => (DataHydrationService.shouldHydrate()
      ? DataHydrationService.getInitialTaskLists()
      : [DEFAULT_LIST]),
    { validate: isTaskListArray, normalize: ensureDefaultList }
  );

  const addTaskList = () => {
    const newList = {
      id: `list-${Date.now()}`,
      title: 'New List',
      filters: []
    };
    setTaskLists([...taskLists, newList]);
    return newList;
  };

  const updateTaskList = (id, updates) => {
    setTaskLists(
      taskLists.map(list => 
        list.id === id ? { ...list, ...updates } : list
      )
    );
  };

  const deleteTaskList = (id) => {
    // Don't allow deleting the default list
    if (id === 'default') return;
    setTaskLists(taskLists.filter(list => list.id !== id));
  };

  // Filter tasks according to the task list's filter configuration
  const getFilteredTasks = (filterConfig, tasks) => {
    if (!filterConfig || filterConfig.length === 0) {
      return tasks;
    }
    
    return tasks.filter(task => {
      // ALL filters must match (AND logic)
      return filterConfig.every(filter => {
        if (filter.type === 'tag') {
          return task.tags && task.tags.includes(filter.value);
        }
        if (filter.type === 'completed') {
          return task.isCompleted === filter.value;
        }
        return true;
      });
    });
  };

  return (
    <ListContext.Provider
      value={{
        taskLists,
        addTaskList,
        updateTaskList,
        deleteTaskList,
        getFilteredTasks
      }}
    >
      {children}
    </ListContext.Provider>
  );
};