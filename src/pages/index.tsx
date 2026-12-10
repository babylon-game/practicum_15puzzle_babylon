import { useCallback } from 'react';
import Content from '../components/Content';
import PageMeta from '../components/PageMeta';
import GameBoard from '../game/GameBoard';
import withUser from '../hoc/withUser';
import { useAddUserMutation } from '../store';

function IndexPage({ user }: { user?: User }) {
  const [postScore] = useAddUserMutation();
  const submitScore = useCallback((score: number) => {
    postScore({ data: { ...user, score }, teamName: 'babylon', ratingFieldName: 'score' });
  }, [postScore, user]);

  return (
    <>
      <PageMeta title="15 Puzzle Game" description="Play 15 puzzle game online" />
      <Content heading="Game" className="flex w-full min-h-[calc(100vh_-_184px)]">
        <GameBoard onScore={submitScore} />
      </Content>
    </>
  );
}

export default withUser(IndexPage);
