import React from "react";
import { Menu, MenuItem, ListItemIcon, ListItemText } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import FlagIcon from "@mui/icons-material/Flag";
import WallpaperIcon from "@mui/icons-material/Wallpaper";

/**
 * The ⋮ menu on a preset or film sim. Owners and admins get edit and delete;
 * the profile banner is the owner's alone; everyone else who is signed in
 * gets Report.
 */
interface ContentActionsMenuProps {
  anchorEl: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  isOwner: boolean;
  /** Owner or admin: may edit and delete. Defaults to isOwner. */
  canManage?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onReport?: () => void;
  deleteTestId?: string;
  /** Owners only: put this item's photo across the top of their profile. */
  onToggleBanner?: () => void;
  /** True when this item's photo is already the profile banner. */
  isBanner?: boolean;
}

const ContentActionsMenu: React.FC<ContentActionsMenuProps> = ({
  anchorEl,
  open,
  onClose,
  isOwner,
  canManage = isOwner,
  onEdit,
  onDelete,
  onReport,
  deleteTestId,
  onToggleBanner,
  isBanner = false,
}) => {
  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          backgroundColor: "background.paper",
          boxShadow: 1,
        },
      }}
    >
      {canManage && (
        <MenuItem onClick={onEdit}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary={isOwner ? "Edit" : "Edit as admin"} />
        </MenuItem>
      )}
      {isOwner && onToggleBanner && (
        <MenuItem
          onClick={() => {
            onToggleBanner();
            onClose();
          }}
        >
          <ListItemIcon>
            <WallpaperIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={
              isBanner ? "Remove as profile banner" : "Use as profile banner"
            }
          />
        </MenuItem>
      )}
      {canManage && (
        <MenuItem onClick={onDelete} data-cy={deleteTestId}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText primary={isOwner ? "Delete" : "Delete as admin"} />
        </MenuItem>
      )}
      {/* Reporting your own upload is meaningless, so owners do not see it. */}
      {!isOwner && onReport && (
        <MenuItem onClick={onReport} data-cy="report-menu-item">
          <ListItemIcon>
            <FlagIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Report" />
        </MenuItem>
      )}
    </Menu>
  );
};

export default ContentActionsMenu;
