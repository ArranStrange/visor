import React from "react";
import { Box, TextField, Button } from "@mui/material";

interface ListHeaderEditProps {
  name: string;
  onNameChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCancel: () => void;
  onSave: () => void;
}

const ListHeaderEdit: React.FC<ListHeaderEditProps> = ({
  name,
  onNameChange,
  onCancel,
  onSave,
}) => {
  return (
    // Name on its own line on phones, with the buttons beneath it.
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        alignItems: { xs: "stretch", sm: "center" },
        gap: 2,
      }}
    >
      <TextField
        fullWidth
        name="name"
        value={name}
        onChange={onNameChange}
        variant="standard"
        inputProps={{ "aria-label": "List name" }}
        sx={{
          flex: 1,
          "& .MuiInputBase-root": {
            typography: "h1",
            fontSize: { xs: "2rem", md: "3rem" },
            lineHeight: (theme) => theme.typography.body1.lineHeight,
            letterSpacing: (theme) => theme.typography.body1.letterSpacing,
          },
        }}
      />
      <Box sx={{ display: "flex", gap: 1.5, flexShrink: 0 }}>
        <Button variant="outlined" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="contained" onClick={onSave} disabled={!name.trim()}>
          Save changes
        </Button>
      </Box>
    </Box>
  );
};

export default ListHeaderEdit;
