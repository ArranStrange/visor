import React from "react";
import { Container, Button } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate } from "react-router-dom";
import DiscussionList from "@/features/discussions/components/DiscussionList";
import PageHeader from "../components/ui/PageHeader";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

const Discussions: React.FC = () => {
  useDocumentMeta({ title: "Discussions" });
  const navigate = useNavigate();

  return (
    <Container maxWidth="lg" sx={{ py: 4, mb: 12 }}>
      <PageHeader
        title="Discussions"
        standfirst="Notes, questions and results from people shooting with these presets and recipes."
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate("/discussions/new")}
            sx={{ borderRadius: 999, px: 2.25 }}
          >
            Start a discussion
          </Button>
        }
      />
      <DiscussionList />
    </Container>
  );
};

export default Discussions;
