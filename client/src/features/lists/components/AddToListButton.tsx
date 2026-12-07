import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useQuery, useMutation } from "@apollo/client";
import {
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
  CircularProgress,
  Alert,
  Box,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import {
  GET_USER_LISTS_FOR_ADD_BUTTON as GET_USER_LISTS,
  ADD_TO_LIST,
  type AddToListMutationData,
  type AddToListMutationVariables,
  type GetUserListsForAddButtonQueryData,
  type GetUserListsForAddButtonQueryVariables,
} from "@/features/lists/graphql/lists";
import { getErrorMessage } from "@/utils/errorHandling";

interface AddToListButtonProps {
  presetId?: string;
  filmSimId?: string;
  itemName: string;
}

const AddToListButton: React.FC<AddToListButtonProps> = ({
  presetId,
  filmSimId,
  itemName,
}) => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const { loading, data, refetch } = useQuery<
    GetUserListsForAddButtonQueryData,
    GetUserListsForAddButtonQueryVariables
  >(GET_USER_LISTS, {
    variables: {
      userId: currentUser?.id ?? "",
    },
    skip: !currentUser?.id,
    onError: (error) => {
      console.error("Error fetching user lists:", error);
      setError("Failed to load your lists");
    },
  });

  const [addToList] = useMutation<
    AddToListMutationData,
    AddToListMutationVariables
  >(ADD_TO_LIST, {
    onCompleted: () => {
      setSuccess("Added to list successfully!");

      refetch();
      setTimeout(() => {
        setOpen(false);
        setSuccess(null);
      }, 1500);
    },
    onError: (error) => {
      console.error("Error adding to list:", error);
      setError(getErrorMessage(error));
      setTimeout(() => setError(null), 3000);
    },
  });

  const handleClick = () => {
    if (!currentUser) {
      navigate("/login", { state: { from: window.location.pathname } });
      return;
    }
    setOpen(true);
  };

  const handleAddToList = async (listId: string) => {
    try {
      if (!presetId && !filmSimId) {
        throw new Error("No item selected to add to list");
      }

      await addToList({
        variables: {
          listId,
          presetIds: presetId ? [presetId] : [],
          filmSimIds: filmSimId ? [filmSimId] : [],
        },
      });
    } catch (err) {
      console.error("Error adding to list:", err);
      setError(getErrorMessage(err, "Failed to add to list"));
    }
  };

  const handleCreateList = () => {
    setOpen(false);
    navigate("/create-list");
  };

  const lists = data?.getUserLists || [];

  return (
    <>
      <IconButton
        onClick={handleClick}
        aria-label={`Add ${itemName} to a list`}
        sx={{
          position: "absolute",
          top: 16,
          right: 16,
          backgroundColor: "background.paper",
          "&:hover": {
            backgroundColor: "action.hover",
          },
        }}
      >
        <AddIcon />
      </IconButton>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Add {itemName} to List</DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}
          {loading ? (
            <Box display="flex" justifyContent="center" p={3}>
              <CircularProgress />
            </Box>
          ) : lists.length === 0 ? (
            <Box textAlign="center" py={3}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                You don't have any lists yet.
              </Typography>
              <Button
                variant="contained"
                onClick={handleCreateList}
                sx={{ mt: 1 }}
              >
                Create Your First List
              </Button>
            </Box>
          ) : (
            <List>
              {lists.map((list) => (
                <ListItem key={list.id} disablePadding>
                  <ListItemButton onClick={() => handleAddToList(list.id)}>
                    <ListItemText
                      primary={list.name}
                      secondary={
                        <Box component="span">
                          {list.description && (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              component="span"
                              sx={{ display: "block", mb: 1 }}
                            >
                              {list.description}
                            </Typography>
                          )}
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            component="span"
                          >
                            {list.presets?.length || 0} presets •{" "}
                            {list.filmSims?.length || 0} film sims
                            {list.isPublic && " • Public"}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreateList} color="primary">
            Create New List
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AddToListButton;
