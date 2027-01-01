import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Button } from "@mui/material";
import api, { errorText } from "../../api";
import { useAuth } from "../../auth";
import EmptyState from "../../components/EmptyState";
import Loading from "../../components/Loading";
import PlayerView from "./PlayerView";

const OtherPlayer = ({ id }) => {
  const [player, setPlayer] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get(`/users/${id}`);
      setPlayer(data);
    } catch (err) {
      setError(errorText(err, "Could not load this player."));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <EmptyState title={error}>
        <Button variant="outlined" onClick={load}>Try again</Button>
        <Button variant="contained" component={Link} to="/squads">See open squads</Button>
      </EmptyState>
    );
  }
  if (!player) return <Loading label="Loading player" />;

  return <PlayerView player={player} record={player.stats} actions={<Button variant="contained" component={Link} to={`/chat/${id}`}>Message</Button>} />;
};

const Player = () => {
  const { id } = useParams();
  const { user } = useAuth();
  if (id === user._id) return <Navigate to="/profile" replace />;
  return <OtherPlayer key={id} id={id} />;
};

export default Player;
