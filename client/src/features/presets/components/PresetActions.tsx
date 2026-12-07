import React from "react";
import { Box, Button } from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import { useNavigate } from "react-router-dom";

interface PresetActionsProps {
  isAuthenticated: boolean;
  onDownload: () => void;
}

const PresetActions: React.FC<PresetActionsProps> = ({
  isAuthenticated,
  onDownload,
}) => {
  const navigate = useNavigate();

  return (
    <>
      {isAuthenticated ? (
        <Button
          onClick={onDownload}
          variant="contained"
          startIcon={<DownloadIcon />}
          sx={{ borderRadius: 999, px: { xs: 2, sm: 2.5 }, height: 40, whiteSpace: "nowrap" }}
        >
          Download
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
            &nbsp;.xmp
          </Box>
        </Button>
      ) : (
        <Button
          onClick={() => navigate("/login")}
          variant="contained"
          startIcon={<DownloadIcon />}
          sx={{ borderRadius: 999, px: { xs: 2, sm: 2.5 }, height: 40, whiteSpace: "nowrap" }}
        >
          Log in to download
        </Button>
      )}
    </>
  );
};

export default PresetActions;
