import React from "react";
import {
  AppBar,
  Toolbar,
  Box,
  IconButton,
  Button,
  useMediaQuery,
  useTheme,
  Menu,
  MenuItem,
  Avatar,
  Divider,
  Typography,
  ListItemIcon,
  ListItemText,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";
import SearchIcon from "@mui/icons-material/Search";
import UploadIcon from "@mui/icons-material/CloudUpload";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import ListIcon from "@mui/icons-material/List";
import CameraAltIcon from "@mui/icons-material/CameraAlt";
import ForumIcon from "@mui/icons-material/Forum";
import LogoutIcon from "@mui/icons-material/Logout";
import LoginIcon from "@mui/icons-material/Login";
import NotificationsIcon from "@mui/icons-material/Notifications";
import FlagIcon from "@mui/icons-material/Flag";
import MenuIcon from "@mui/icons-material/Menu";
import { useAuth } from "../../context/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import Logo from "../../assets/VISOR.png";
import NotificationBell from "@/features/notifications/components/NotificationBell";
import PrimaryCameraPicker from "./PrimaryCameraPicker";

const NavBar: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  // Below md the main sections live in a menu instead of the bar.
  const showSectionLinks = useMediaQuery(theme.breakpoints.up("md"));
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout, isAuthenticated } = useAuth();
  const isAdmin = useIsAdmin();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [guestMenuAnchor, setGuestMenuAnchor] =
    React.useState<null | HTMLElement>(null);
  const [isVisible, setIsVisible] = React.useState(true);
  const lastScrollY = React.useRef(0);

  React.useEffect(setupScrollTracking, []);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleMenuClose();
  };

  // Public sections, so visitors who aren't logged in can find them too.
  const sectionLinks = [
    { text: "Browse", to: "/search" },
    { text: "Lists", to: "/browse-lists" },
    { text: "Discussions", to: "/discussions" },
  ];

  const goTo = (to: string) => {
    handleMenuClose();
    setGuestMenuAnchor(null);
    navigate(to);
  };

  const menuItems = [
    {
      text: "Profile",
      icon: <AccountCircleIcon />,
      onClick: handleProfileClick,
      divider: true,
    },
    {
      text: "My Lists",
      icon: <ListIcon />,
      onClick: handleMyListsClick,
    },
    {
      text: "Wallet",
      icon: <CameraAltIcon />,
      onClick: handleWalletClick,
      divider: true,
    },
    ...(showSectionLinks
      ? []
      : [
          {
            text: "Browse Lists",
            icon: <ListIcon />,
            onClick: handleBrowseListsClick,
          },
          {
            text: "Discussions",
            icon: <ForumIcon />,
            onClick: handleDiscussionsClick,
          },
        ]),
    {
      text: "Notifications",
      icon: <NotificationsIcon />,
      onClick: handleNotificationsClick,
    },
    // The moderation queue is only worth a menu row to the people who can
    // act on it.
    ...(isAdmin
      ? [
          {
            text: "Reports",
            icon: <FlagIcon />,
            onClick: handleReportsClick,
          },
        ]
      : []),
  ];

  return (
    <AppBar
      position="sticky"
      elevation={2}
      sx={{
        backgroundColor: "background.paper",
        transform: isVisible ? "translateY(0)" : "translateY(-100%)",
        transition: "transform 0.2s ease-in-out",
      }}
    >
      <Toolbar sx={{ justifyContent: "space-between", gap: 2 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            cursor: "pointer",
          }}
          onClick={() => navigate("/")}
        >
          <img src={Logo} alt="VISOR logo" style={{ height: 28 }} />
        </Box>

        {showSectionLinks && (
          <Box
            component="nav"
            aria-label="Sections"
            sx={{ display: "flex", gap: 0.5, mr: "auto" }}
          >
            {sectionLinks.map((link) => {
              const active = pathname.startsWith(link.to);
              return (
                <Button
                  key={link.to}
                  onClick={() => navigate(link.to)}
                  color="inherit"
                  size="small"
                  aria-current={active ? "page" : undefined}
                  sx={{
                    textTransform: "none",
                    fontWeight: active ? 700 : 500,
                    opacity: active ? 1 : 0.75,
                    "&:hover": { opacity: 1 },
                  }}
                >
                  {link.text}
                </Button>
              );
            })}
          </Box>
        )}

        <Box
          sx={{ display: "flex", alignItems: "center", gap: isMobile ? 1 : 2 }}
        >
          <PrimaryCameraPicker />
          <IconButton
            onClick={() =>
              navigate("/search", { state: { focusSearch: true } })
            }
            color="inherit"
            aria-label="Search"
          >
            <SearchIcon />
          </IconButton>
          {isAuthenticated && (
            <>
              <NotificationBell />
              <IconButton
                data-testid="upload-icon"
                aria-label="Upload"
                onClick={() => navigate("/upload")}
                color="inherit"
              >
                <UploadIcon />
              </IconButton>
            </>
          )}

          {isAuthenticated && user ? (
            <>
              <IconButton
                onClick={handleMenuOpen}
                aria-label="Account menu"
                aria-haspopup="menu"
                color="inherit"
                sx={{ ml: 1 }}
              >
                <Avatar
                  src={user.avatar}
                  alt={user.username}
                  sx={{
                    width: 32,
                    height: 32,
                    bgcolor: user.avatar ? "transparent" : "primary.main",
                  }}
                >
                  {user.username?.[0]?.toUpperCase()}
                </Avatar>
              </IconButton>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                PaperProps={{
                  elevation: 0,
                  sx: {
                    overflow: "visible",
                    filter: (theme) =>
                      `drop-shadow(0px 2px 8px ${theme.palette.overlay.scrimMedium})`,
                    mt: 1.5,
                    "& .MuiAvatar-root": {
                      width: 32,
                      height: 32,
                      ml: -0.5,
                      mr: 1,
                    },
                    "& .MuiMenuItem-root": {
                      px: 2,
                      py: 1.5,
                    },
                  },
                }}
                transformOrigin={{ horizontal: "right", vertical: "top" }}
                anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
              >
                <Box sx={{ px: 2, py: 1.5 }}>
                  <Typography variant="subtitle1" fontWeight="bold">
                    {user.username}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {user.email}
                  </Typography>
                </Box>
                <Divider />
                {menuItems.map((item) => (
                  <React.Fragment key={item.text}>
                    <MenuItem onClick={item.onClick}>
                      <ListItemIcon>{item.icon}</ListItemIcon>
                      <ListItemText>{item.text}</ListItemText>
                    </MenuItem>
                    {item.divider && <Divider />}
                  </React.Fragment>
                ))}
                <MenuItem onClick={handleLogout}>
                  <ListItemIcon>
                    <LogoutIcon />
                  </ListItemIcon>
                  <ListItemText>Log Out</ListItemText>
                </MenuItem>
              </Menu>
            </>
          ) : (
            <>
              {!showSectionLinks && (
                <>
                  <IconButton
                    aria-label="Menu"
                    aria-haspopup="menu"
                    onClick={(e) => setGuestMenuAnchor(e.currentTarget)}
                    color="inherit"
                  >
                    <MenuIcon />
                  </IconButton>
                  <Menu
                    anchorEl={guestMenuAnchor}
                    open={Boolean(guestMenuAnchor)}
                    onClose={() => setGuestMenuAnchor(null)}
                    transformOrigin={{ horizontal: "right", vertical: "top" }}
                    anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                  >
                    {sectionLinks.map((link) => (
                      <MenuItem key={link.to} onClick={() => goTo(link.to)}>
                        {link.text}
                      </MenuItem>
                    ))}
                    <Divider />
                    <MenuItem onClick={() => goTo("/login")}>
                      <ListItemIcon>
                        <LoginIcon />
                      </ListItemIcon>
                      <ListItemText>Log in</ListItemText>
                    </MenuItem>
                  </Menu>
                </>
              )}
              <Button
                variant="outlined"
                color="primary"
                size="small"
                onClick={() => navigate("/login")}
                sx={{
                  display: { xs: "none", sm: "inline-flex" },
                  borderRadius: 2,
                }}
              >
                Login
              </Button>
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );

  function setupScrollTracking() {
    function handleScroll() {
      const currentScrollY = window.scrollY;

      if (currentScrollY < 10) {
        setIsVisible(true);
        lastScrollY.current = currentScrollY;
        return;
      }

      if (Math.abs(currentScrollY - lastScrollY.current) > 5) {
        setIsVisible(currentScrollY < lastScrollY.current);
        lastScrollY.current = currentScrollY;
      }
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }

  function handleProfileClick() {
    handleMenuClose();
    navigate(`/profile/${user?.id}`);
  }

  function handleMyListsClick() {
    handleMenuClose();
    navigate("/lists");
  }

  function handleWalletClick() {
    handleMenuClose();
    navigate("/wallet");
  }

  function handleBrowseListsClick() {
    handleMenuClose();
    navigate("/browse-lists");
  }

  function handleDiscussionsClick() {
    handleMenuClose();
    navigate("/discussions");
  }

  function handleNotificationsClick() {
    handleMenuClose();
    navigate("/notifications");
  }

  function handleReportsClick() {
    handleMenuClose();
    navigate("/admin/reports");
  }
};

export default NavBar;
